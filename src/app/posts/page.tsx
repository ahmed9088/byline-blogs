import type { Metadata } from 'next';
import BlogListing from '../../components/BlogListing';
import type { ContentApiResponse, ContentCategory, ContentPost } from '../../lib/content-types';
import { getPublicApiUrl, SITE_URL } from '../../lib/site';

interface PageProps {
  searchParams: Promise<{
    page?: string | string[];
    category?: string | string[];
    search?: string | string[];
  }>;
}

export const metadata: Metadata = {
  title: 'All Publications & Technical Essays',
  description: 'Explore the complete archive of technical essays, engineering papers, research reports, and editorial coverage on Bylines.dev.',
  alternates: {
    canonical: `${SITE_URL}/posts`,
  },
  openGraph: {
    title: 'All Publications & Technical Essays | Bylines.dev',
    description: 'Explore the complete archive of technical essays, engineering papers, research reports, and editorial coverage on Bylines.dev.',
    url: `${SITE_URL}/posts`,
    type: 'website',
  },
};

async function fetchPostsData<T>(path: string, revalidateSeconds: number): Promise<ContentApiResponse<T> | null> {
  try {
    const response = await fetch(getPublicApiUrl(path), {
      next: { revalidate: revalidateSeconds },
    });
    if (!response.ok) throw new Error(`API returned ${response.status} for ${path}`);
    return await response.json() as ContentApiResponse<T>;
  } catch (error) {
    console.error(`Failed to load publications page data from ${path}:`, error);
    return null;
  }
}

function toCardPost(post: ContentPost): ContentPost {
  return {
    _id: post._id,
    title: post.title,
    slug: post.slug,
    summary: post.summary,
    featuredImage: post.featuredImage,
    category: post.category,
    author: post.author,
    readingTime: post.readingTime,
  };
}

export default async function PostsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const pageParam = Array.isArray(params.page) ? params.page[0] : params.page;
  const category = Array.isArray(params.category) ? params.category[0] : params.category;
  const search = Array.isArray(params.search) ? params.search[0] : params.search;
  const requestedPage = Number.parseInt(pageParam || '1', 10);
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const query = new URLSearchParams({
    page: String(page),
    limit: '9',
    status: 'published',
  });
  if (category) query.set('category', category);
  if (search) query.set('search', search);

  const [postsData, categoriesData] = await Promise.all([
    fetchPostsData<ContentPost>(`/posts?${query.toString()}`, 60),
    fetchPostsData<ContentCategory>('/categories', 3600),
  ]);
  const posts = postsData?.success && Array.isArray(postsData.posts)
    ? postsData.posts.map(toCardPost)
    : [];
  const categories = categoriesData?.success && Array.isArray(categoriesData.categories)
    ? categoriesData.categories
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <BlogListing
        initialPosts={posts}
        initialCategories={categories}
        initialPage={page}
        initialCategory={category || ''}
        initialSearch={search || ''}
        initialTotalPages={postsData?.pages || 1}
      />
    </div>
  );
}
