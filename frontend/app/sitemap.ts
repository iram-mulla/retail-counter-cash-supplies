import type { MetadataRoute } from 'next';

const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NEXT_PUBLIC_VERCEL_URL ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}` : 'http://localhost:3000');
const siteUrl = rawSiteUrl.replace(/\/+$/, '');

const rawApiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const apiBase = rawApiBase.replace(/\/+$/, '');

type ProductLite = { slug?: string; updatedAt?: string; status?: string };
type CategoryLite = { slug?: string; updatedAt?: string; isActive?: boolean };

// Backend caps `limit` at 100, so page through active products rather than
// requesting limit=200 (which returns 400 and silently drops product URLs).
const SITEMAP_PAGE_LIMIT = 100;
const MAX_SITEMAP_PAGES = 20;

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function fetchActiveProducts(): Promise<ProductLite[]> {
  const products: ProductLite[] = [];
  for (let page = 1; page <= MAX_SITEMAP_PAGES; page += 1) {
    const res = await fetchJson<{
      success?: boolean;
      products?: ProductLite[];
      totalPages?: number;
    }>(`${apiBase}/products?status=active&limit=${SITEMAP_PAGE_LIMIT}&page=${page}`);
    if (!res?.products?.length) break;
    products.push(...res.products);
    const totalPages = typeof res.totalPages === 'number' ? res.totalPages : page;
    if (page >= totalPages) break;
  }
  return products;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${siteUrl}/products`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteUrl}/enquiry`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
  ];

  const [products, categoriesRes] = await Promise.all([
    fetchActiveProducts(),
    fetchJson<{ success?: boolean; categories?: CategoryLite[] }>(`${apiBase}/categories`),
  ]);

  const seen = new Set(staticRoutes.map((r) => r.url));
  const dynamic: MetadataRoute.Sitemap = [];

  for (const p of products) {
    if (!p?.slug || p.status && p.status !== 'active') continue;
    const url = `${siteUrl}/products/${encodeURIComponent(p.slug)}`;
    if (seen.has(url)) continue;
    seen.add(url);
    dynamic.push({ url, lastModified: p.updatedAt ? new Date(p.updatedAt) : now, changeFrequency: 'weekly', priority: 0.8 });
  }

  for (const c of categoriesRes?.categories || []) {
    if (!c?.slug || c.isActive === false) continue;
    const url = `${siteUrl}/categories/${encodeURIComponent(c.slug)}`;
    if (seen.has(url)) continue;
    seen.add(url);
    dynamic.push({ url, lastModified: c.updatedAt ? new Date(c.updatedAt) : now, changeFrequency: 'weekly', priority: 0.7 });
  }

  return [...staticRoutes, ...dynamic];
}
