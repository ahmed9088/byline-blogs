import { MetadataRoute } from 'next';
import type { ContentApiResponse, ContentCategory, ContentPost } from '../lib/content-types';
import { getPublicApiUrl, SITE_URL } from '../lib/site';

export const dynamic = 'force-dynamic';

async function fetchSitemapData<T>(path: string, revalidateSeconds: number): Promise<T | null> {
  try {
    const response = await fetch(getPublicApiUrl(path), {
      next: { revalidate: revalidateSeconds },
    });
    if (!response.ok) {
      throw new Error(`API returned ${response.status} for ${path}`);
    }
    return await response.json() as T;
  } catch (error) {
    console.error(`Failed to load sitemap data from ${path}:`, error);
    return null;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: 'always',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/posts`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/category`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/privacy-policy`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/terms-and-conditions`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];

  try {
    const [postsData, catData, tagsData] = await Promise.all([
      fetchSitemapData<ContentApiResponse<ContentPost>>('/posts?status=published&limit=200', 60),
      fetchSitemapData<ContentApiResponse<ContentCategory>>('/categories', 3600),
      fetchSitemapData<ContentApiResponse<{ slug: string; updatedAt?: string }>>('/tags', 3600),
    ]);

    if (postsData?.success && Array.isArray(postsData.posts)) {
      postsData.posts.forEach((post) => {
        routes.push({
          url: `${SITE_URL}/post/${post.slug}`,
          lastModified: post.updatedAt ? new Date(post.updatedAt) : new Date(post.publishedAt || Date.now()),
          changeFrequency: 'weekly',
          priority: post.isFeatured ? 0.9 : 0.8,
        });
      });
    }

    if (catData?.success && Array.isArray(catData.categories)) {
      catData.categories.forEach((cat) => {
        routes.push({
          url: `${SITE_URL}/category/${cat.slug}`,
          lastModified: cat.updatedAt ? new Date(cat.updatedAt) : undefined,
          changeFrequency: 'daily',
          priority: 0.85,
        });
      });
    }

    if (tagsData?.success && Array.isArray(tagsData.tags)) {
      tagsData.tags.forEach((tag) => {
        routes.push({
          url: `${SITE_URL}/tag/${tag.slug}`,
          lastModified: tag.updatedAt ? new Date(tag.updatedAt) : undefined,
          changeFrequency: 'weekly',
          priority: 0.7,
        });
      });
    }
  } catch (error) {
    console.error('Error generating dynamic sitemap:', error);
  }

  return routes;
}
