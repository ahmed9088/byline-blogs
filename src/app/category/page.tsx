import type { Metadata } from 'next';
import CategoryDirectory from '../../components/CategoryDirectory';
import { BreadcrumbJSONLD } from '../../components/JSONLD';
import { getPublicCategories } from '../../lib/public-content';
import { SITE_URL } from '../../lib/site';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Browse Topics',
  description: 'Explore reporting and essays across the subjects covered by Bylines Journal.',
  alternates: { canonical: `${SITE_URL}/category` },
};

export default async function AllCategoriesPage() {
  const categories = await getPublicCategories();

  return (
    <>
      <BreadcrumbJSONLD
        items={[
          { name: 'Home', url: SITE_URL },
          { name: 'Topics', url: `${SITE_URL}/category` },
        ]}
      />
      <CategoryDirectory categories={categories || []} unavailable={categories === null} />
    </>
  );
}
