import type { ContentApiResponse, ContentCategory } from './content-types';
import { getPublicApiUrl } from './site';

export async function getPublicApiData<T>(
  path: string,
  revalidateSeconds: number,
): Promise<ContentApiResponse<T> | null> {
  try {
    const response = await fetch(getPublicApiUrl(path), {
      next: { revalidate: revalidateSeconds },
    });

    if (!response.ok) {
      throw new Error(`Public content API returned ${response.status} for ${path}`);
    }

    const result = await response.json() as ContentApiResponse<T>;
    if (!result.success) {
      throw new Error(`Public content API returned an unsuccessful response for ${path}`);
    }
    return result;
  } catch (error) {
    console.error(`Failed to load public content from ${path}:`, error);
    return null;
  }
}

export async function getPublicCategories(): Promise<ContentCategory[] | null> {
  const result = await getPublicApiData<ContentCategory>('/categories', 3600);
  if (!result || !Array.isArray(result.categories)) {
    if (result) console.error('Categories API returned an incomplete response.');
    return null;
  }
  return result.categories;
}
