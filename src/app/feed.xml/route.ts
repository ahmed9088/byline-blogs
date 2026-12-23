import { NextResponse } from 'next/server';
import type { ContentApiResponse, ContentPost } from '../../lib/content-types';
import { getPublicApiUrl, SITE_URL } from '../../lib/site';
import { escapeXml } from '../../lib/xml.js';

export const revalidate = 60; // Cache for 60 seconds

export async function GET() {
  let posts: ContentPost[] = [];
  try {
    const res = await fetch(getPublicApiUrl('/posts?status=published&limit=50'), { next: { revalidate: 60 } });
    if (!res.ok) {
      throw new Error(`Posts API returned ${res.status} for the RSS feed.`);
    }
    const data: ContentApiResponse<ContentPost> = await res.json();
    if (!data.success || !Array.isArray(data.posts)) {
      throw new Error('Posts API returned an incomplete response for the RSS feed.');
    }
    posts = data.posts;
  } catch (error) {
    console.error('Error fetching posts for RSS feed:', error);
  }

  const itemsXml = posts.map((post) => {
    const postUrl = `${SITE_URL}/post/${encodeURIComponent(post.slug)}`;
    const publishedDate = new Date(post.publishedAt || post.updatedAt || Date.now());
    const pubDate = (Number.isNaN(publishedDate.getTime()) ? new Date() : publishedDate).toUTCString();
    const author = post.author?.name || 'Bylines.dev Desk';
    const category = post.category?.name || 'General';
    const enclosureTag = post.featuredImage
      ? `<media:content url="${escapeXml(post.featuredImage)}" medium="image" />`
      : '';

    return `
    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(postUrl)}</link>
      <guid isPermaLink="true">${escapeXml(postUrl)}</guid>
      <pubDate>${pubDate}</pubDate>
      <author>${escapeXml(author)}</author>
      <category>${escapeXml(category)}</category>
      <description>${escapeXml(post.summary || post.title)}</description>
      ${enclosureTag}
    </item>`;
  }).join('');

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Bylines.dev - Independent Technical &amp; Editorial Publishing</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>Expert-driven engineering papers, technical journalism, and research reports covering systems architecture, AI models, neuroscience, cybersecurity, and modern design.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(SITE_URL)}/feed.xml" rel="self" type="application/rss+xml" />
    ${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(rssXml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 's-maxage=60, stale-while-revalidate=300',
    },
  });
}
