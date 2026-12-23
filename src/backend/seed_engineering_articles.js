import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { engineeringAiArticles } from './content/engineering_ai_articles.js';

dotenv.config();

const TARGET_PUBLISHED_TOTAL = 100;
const WORD_COUNT_MIN = 300;
const WORD_COUNT_MAX = 500;

const countWords = (value) => value.trim().split(/\s+/).filter(Boolean).length;

const getArticleWordCount = (article) =>
  countWords([
    article.title,
    article.summary,
    article.tradeoff,
    ...article.sections.flatMap(([heading, text]) => [heading, text]),
    ...article.checklist,
  ].join(' '));

const validateArticles = () => {
  const seenSlugs = new Set();

  for (const article of engineeringAiArticles) {
    if (!article.title || !article.slug || !article.summary || !article.category || !article.sourceName) {
      throw new Error('Every article must include a title, slug, summary, category, and source name.');
    }
    if (seenSlugs.has(article.slug)) {
      throw new Error(`Duplicate article slug: ${article.slug}`);
    }
    seenSlugs.add(article.slug);

    if (article.sections.length < 5 || article.checklist.length < 3) {
      throw new Error(`Article "${article.slug}" is missing substantive sections or checklist items.`);
    }

    const source = new URL(article.sourceUrl);
    if (source.protocol !== 'https:') {
      throw new Error(`Article "${article.slug}" must use an HTTPS source URL.`);
    }

    const wordCount = getArticleWordCount(article);
    if (wordCount < WORD_COUNT_MIN || wordCount > WORD_COUNT_MAX) {
      throw new Error(
        `Article "${article.slug}" has ${wordCount} words; expected ${WORD_COUNT_MIN}-${WORD_COUNT_MAX}.`
      );
    }
  }

};

const escapeHtml = (value) =>
  value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);

const renderContent = (article) => `
  <p class="lead">${escapeHtml(article.summary)}</p>
  ${article.sections.map(([heading, text]) => `
    <h2>${escapeHtml(heading)}</h2>
    <p>${escapeHtml(text)}</p>
  `).join('')}
  <h2>Practical checklist</h2>
  <ul>${article.checklist.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
  <h2>Trade-off to consider</h2>
  <p>${escapeHtml(article.tradeoff)}</p>
  <p>Further reading: <a href="${escapeHtml(article.sourceUrl)}" rel="noopener noreferrer">${escapeHtml(article.sourceName)}</a></p>
`;

const requireDatabaseConfiguration = () => {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const authorId = process.env.ENGINEERING_ARTICLES_AUTHOR_ID;

  if (!url || !serviceRoleKey || !authorId) {
    throw new Error(
      'Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and ENGINEERING_ARTICLES_AUTHOR_ID in the local environment. Do not paste credentials into chat.'
    );
  }

  return { url, serviceRoleKey, authorId };
};

const parseExpectedPublishCount = () => {
  const countIndex = process.argv.indexOf('--expected-count');
  if (countIndex === -1 || process.argv.indexOf('--expected-count', countIndex + 1) !== -1) {
    throw new Error('Publishing requires one --expected-count so the approved scope is explicit.');
  }

  const expectedCount = Number(process.argv[countIndex + 1]);
  if (!Number.isSafeInteger(expectedCount) || expectedCount < 0) {
    throw new Error('--expected-count must be a non-negative integer.');
  }
  return expectedCount;
};

const publishArticles = async () => {
  const confirmPublish = process.argv.includes('--confirm-publish');
  const publishAll = process.argv.includes('--publish-all');
  const expectedCount = confirmPublish ? parseExpectedPublishCount() : null;
  const { url, serviceRoleKey, authorId } = requireDatabaseConfiguration();
  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const { count: publishedCount, error: countError } = await supabase
    .from('posts')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'published');
  if (countError) throw countError;

  const { data: existingPosts, error: postsError } = await supabase
    .from('posts')
    .select('slug')
    .in('slug', engineeringAiArticles.map(({ slug }) => slug));
  if (postsError) throw postsError;
  const existingSlugs = new Set(existingPosts.map(({ slug }) => slug));

  const requiredCount = Math.max(0, TARGET_PUBLISHED_TOTAL - (publishedCount || 0));
  const availableArticles = engineeringAiArticles.filter(({ slug }) => !existingSlugs.has(slug));
  if (!publishAll && availableArticles.length < requiredCount) {
    throw new Error(
      `Need ${requiredCount} new posts to reach ${TARGET_PUBLISHED_TOTAL}, but only ${availableArticles.length} unused articles remain. No posts were inserted.`
    );
  }

  const selectedArticles = publishAll ? availableArticles : availableArticles.slice(0, requiredCount);
  if (!confirmPublish) {
    const projectedTotal = (publishedCount || 0) + selectedArticles.length;
    console.log(`Preview only: ${publishedCount || 0} posts are published; ${selectedArticles.length} new articles would bring the total to ${publishAll ? projectedTotal : Math.min(TARGET_PUBLISHED_TOTAL, projectedTotal)}.`);
    console.log('No posts were written. Publish with --confirm-publish --expected-count <preview-count>.');
    return;
  }
  if (selectedArticles.length !== expectedCount) {
    throw new Error(
      `Expected ${expectedCount} new articles, but the current database state would publish ${selectedArticles.length}. No articles were inserted.`
    );
  }
  if (selectedArticles.length === 0) {
    console.log(`Already at ${publishedCount} published posts; no changes made.`);
    return;
  }

  const categorySlugs = [...new Set(selectedArticles.map(({ category }) => category))];
  const { data: categories, error: categoriesError } = await supabase
    .from('categories')
    .select('id,slug')
    .in('slug', categorySlugs);
  if (categoriesError) throw categoriesError;
  const categoryIds = new Map(categories.map(({ id, slug }) => [slug, id]));
  const missingCategories = categorySlugs.filter((slug) => !categoryIds.has(slug));
  if (missingCategories.length > 0) {
    throw new Error(`Missing existing categories: ${missingCategories.join(', ')}. No posts were inserted.`);
  }

  const { data: author, error: authorError } = await supabase
    .from('users')
    .select('id,role')
    .eq('id', authorId)
    .maybeSingle();
  if (authorError) throw authorError;
  if (!author || author.role !== 'Author') {
    throw new Error('ENGINEERING_ARTICLES_AUTHOR_ID must identify an existing user with the Author role. No posts were inserted.');
  }

  let insertedCount = 0;
  for (const article of selectedArticles) {
    const { error } = await supabase.from('posts').insert({
      title: article.title,
      slug: article.slug,
      content: renderContent(article),
      summary: article.summary,
      author_id: author.id,
      category_id: categoryIds.get(article.category),
      status: 'published',
      published_at: new Date().toISOString(),
      reading_time: `${Math.ceil(getArticleWordCount(article) / 200)} min read`,
      seo: {
        metaTitle: article.title,
        metaDescription: article.summary,
      },
    });
    if (error) {
      throw new Error(`Stopped after ${insertedCount} inserts at "${article.slug}": ${error.message}`);
    }
    insertedCount += 1;
    console.log(`Published ${insertedCount}/${selectedArticles.length}: ${article.slug}`);
  }

  const { count: finalCount, error: finalCountError } = await supabase
    .from('posts')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'published');
  if (finalCountError) throw finalCountError;
  const expectedFinalCount = publishAll
    ? (publishedCount || 0) + selectedArticles.length
    : TARGET_PUBLISHED_TOTAL;
  if ((finalCount || 0) < expectedFinalCount) {
    throw new Error(`Inserted ${insertedCount} posts, but the published total is ${finalCount}; expected at least ${expectedFinalCount}.`);
  }

  console.log(`Published ${insertedCount} articles. Published-post total: ${finalCount}.`);
};

try {
  validateArticles();
  if (process.argv.includes('--validate-only')) {
    console.log(`Validated ${engineeringAiArticles.length} articles (${WORD_COUNT_MIN}-${WORD_COUNT_MAX} words each). No database connection made.`);
  } else {
    await publishArticles();
  }
} catch (error) {
  console.error(`[Engineering Article Seed] ${error.message}`);
  process.exitCode = 1;
}
