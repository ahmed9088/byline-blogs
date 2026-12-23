import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeCommonPileLicense,
  normalizeCommonPileRow,
  normalizeOpenAlexWork,
  normalizeWikimediaLicense,
  normalizeWikimediaPage,
  parseRssFeed,
  validateRssFeedConfig,
} from './adapters.js';

const licensedFeed = {
  name: 'Example publication',
  url: 'https://example.org/feed/',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  rightsUrl: 'https://example.org/reuse',
  attribution: 'Credit the author and original article; note changes.',
  allowsCommercialUse: true,
  allowsRedistribution: true,
  allowsDerivatives: true,
};

test('Common Pile accepts only the supported attribution and share-alike licenses', () => {
  assert.equal(normalizeCommonPileLicense('Creative Commons - Attribution - https://creativecommons.org/licenses/by/4.0/').name, 'CC BY 4.0');
  assert.equal(normalizeCommonPileLicense('Creative Commons - Attribution-ShareAlike - https://creativecommons.org/licenses/by-sa/4.0/').name, 'CC BY-SA 4.0');
  assert.equal(normalizeCommonPileLicense('CC BY-NC 4.0'), null);

  const record = normalizeCommonPileRow({
    id: '42',
    source: 'news-example',
    created: 'Published on December 13, 2021',
    text: 'A useful title\nFull reusable article text.',
    metadata: {
      author: 'A. Writer',
      license: 'Creative Commons - Attribution - https://creativecommons.org/licenses/by/4.0/',
      url: 'https://example.org/article',
    },
  });

  assert.equal(record.source_type, 'common_pile_news');
  assert.equal(record.review_status, 'unreviewed');
  assert.equal(record.content_text, 'A useful title\nFull reusable article text.');
  assert.equal(normalizeCommonPileRow({
    id: '43',
    text: 'Unlicensed content',
    metadata: { license: 'All rights reserved', url: 'https://example.org/article' },
  }), null);
});

test('OpenAlex is stored as CC0 metadata and never as copied article text', () => {
  const record = normalizeOpenAlexWork({
    id: 'https://openalex.org/W1',
    doi: 'https://doi.org/10.1000/example',
    title: 'A research title',
    publication_date: '2025-02-03',
    publication_year: 2025,
    authorships: [{ author: { display_name: 'Researcher One' } }],
    topics: [{ id: 'https://openalex.org/T1', display_name: 'Research topic' }],
  });

  assert.equal(record.reuse_type, 'metadata_only');
  assert.equal(record.content_text, null);
  assert.equal(record.license_name, 'CC0 1.0 (OpenAlex metadata)');
  assert.equal(record.author, 'Researcher One');
});

test('Wikimedia requires a recognized license and retains revision attribution', () => {
  const license = normalizeWikimediaLicense({
    text: 'Creative Commons Attribution-Share Alike 4.0',
    url: 'https://creativecommons.org/licenses/by-sa/4.0/deed.en',
  });
  assert.ok(license);
  assert.equal(normalizeWikimediaLicense({
    text: 'Custom terms',
    url: 'https://example.org/terms',
  }), null);

  const record = normalizeWikimediaPage({
    pageid: 10,
    title: 'Sample page',
    fullurl: 'https://en.wikipedia.org/wiki/Sample_page',
    extract: 'A short introduction.',
    lastrevid: 99,
  }, { language: 'en', license });

  assert.equal(record.review_status, 'unreviewed');
  assert.match(record.attribution, /oldid=99/);
  assert.match(record.attribution, /Wikipedia contributors/);
});

test('RSS content requires explicit commercial, redistribution, and derivative rights', () => {
  assert.throws(
    () => validateRssFeedConfig({ ...licensedFeed, allowsDerivatives: false }),
    /commercial reuse, redistribution, and derivatives/
  );

  const [record] = parseRssFeed(`<?xml version="1.0"?>
    <rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
      <channel>
        <item>
          <title>Licensed story &#039;s</title>
          <link>https://example.org/story</link>
          <guid>story-1</guid>
          <dc:creator>J. Reporter</dc:creator>
          <pubDate>Mon, 01 Dec 2025 10:00:00 GMT</pubDate>
          <content:encoded><![CDATA[<p>Full <strong>story</strong> &amp; details.</p><script>alert(1)</script><img src="https://example.org/image.jpg" />]]></content:encoded>
        </item>
      </channel>
    </rss>`, licensedFeed);

  assert.equal(record.title, "Licensed story 's");
  assert.equal(record.author, 'J. Reporter');
  assert.equal(record.content_text, 'Full story & details.');
  assert.equal(record.review_status, 'unreviewed');
  assert.equal(record.license_url, licensedFeed.licenseUrl);
});
