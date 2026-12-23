import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildPublicSourcePost,
  makeSourcePostSlug,
  validatePublishableSourceItem,
} from './publisher.js';

const commonPileItem = {
  id: '12345678-1234-1234-1234-123456789abc',
  source_type: 'common_pile_news',
  source_key: 'news-360info:42',
  title: 'A licensed article',
  content_text: 'A licensed article\nA source paragraph with <script>alert(1)</script>.',
  source_url: 'https://360info.org/article/',
  author: 'A. Writer',
  license_name: 'CC BY 4.0',
  license_url: 'https://creativecommons.org/licenses/by/4.0/',
  attribution: 'Existing source attribution.',
  reuse_type: 'licensed_content',
  review_status: 'unreviewed',
  metadata: { source: 'news-360info' },
};

test('publishing preserves source credit and escapes source HTML', () => {
  const post = buildPublicSourcePost(commonPileItem, {
    authorId: 'author-id',
    categoryId: 'category-id',
    publishedAt: '2026-12-23T00:00:00.000Z',
  });

  assert.match(post.content, /Originally published under Creative Commons by 360info/);
  assert.match(post.content, /CC BY 4\.0/);
  assert.match(post.content, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(post.content, /<script>/);
  assert.equal(post.seo.sourceItemId, commonPileItem.id);
  assert.equal(post.author_id, 'author-id');
});

test('publishing rejects source URLs or licenses outside the approved source policy', () => {
  assert.throws(
    () => validatePublishableSourceItem({
      ...commonPileItem,
      source_url: 'https://unrelated.example/article',
    }),
    /360info source, domain, and CC BY 4\.0/
  );

  assert.throws(
    () => validatePublishableSourceItem({
      ...commonPileItem,
      license_name: 'CC BY-NC 4.0',
      license_url: 'https://creativecommons.org/licenses/by-nc/4.0/',
    }),
    /360info source, domain, and CC BY 4\.0/
  );
});

test('short Wikimedia extracts are labeled as reference briefs under share-alike terms', () => {
  const item = {
    id: '22345678-1234-1234-1234-123456789abc',
    source_type: 'wikimedia',
    source_key: 'en:10:99',
    title: 'Software engineering',
    content_text: 'A short encyclopedia introduction.',
    source_url: 'https://en.wikipedia.org/wiki/Software_engineering',
    author: 'Wikipedia contributors',
    license_name: 'Creative Commons Attribution-Share Alike 4.0',
    license_url: 'https://creativecommons.org/licenses/by-sa/4.0/deed.en',
    attribution: 'Wikipedia contributors; revision link; CC BY-SA 4.0.',
    reuse_type: 'licensed_content',
    review_status: 'unreviewed',
    metadata: {
      language: 'en',
      revision_id: 99,
      revision_url: 'https://en.wikipedia.org/w/index.php?title=Software_engineering&oldid=99',
    },
  };
  const post = buildPublicSourcePost(item, {
    authorId: 'author-id',
    categoryId: 'category-id',
    publishedAt: '2026-12-23T00:00:00.000Z',
  });

  assert.equal(post.seo.sourceFormat, 'reference_brief');
  assert.match(post.content, /Reference brief/);
  assert.match(post.content, /same Creative Commons Attribution-Share Alike 4\.0 license/);
  assert.match(post.content, /oldid=99/);
});

test('source slug includes a stable source-item suffix', () => {
  const first = makeSourcePostSlug(commonPileItem);
  const second = makeSourcePostSlug({ ...commonPileItem, id: '22345678-1234-1234-1234-123456789abc' });

  assert.notEqual(first, second);
  assert.match(first, /^licensed-source-common-pile-news-a-licensed-article-/);
});
