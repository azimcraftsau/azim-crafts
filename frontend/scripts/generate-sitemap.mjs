import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { allProducts } from '../src/data/products.js';
import { featuredCategories } from '../src/data/categories.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_URL = 'https://azimcrafts.com';
const today = new Date().toISOString().split('T')[0];

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toAbsoluteUrl(p) {
  if (!p) return '';
  if (/^https?:\/\//i.test(p)) return p;
  const normalized = p.startsWith('/') ? p : `/${p}`;
  return `${SITE_URL}${encodeURI(normalized)}`;
}

async function loadCatalogProducts() {
  try {
    const res = await fetch(`https://azimcrafts.com/api/products?_t=${Date.now()}`, {
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
    }
  } catch {
    // Fallback to static catalog when offline
  }
  return allProducts;
}

const catalogProducts = await loadCatalogProducts();
const activeCategorySet = new Set(catalogProducts.map((p) => p?.category).filter(Boolean));

const urls = [
  { loc: `${SITE_URL}/`, changefreq: 'daily', priority: '1.0' },
  { loc: `${SITE_URL}/products`, changefreq: 'daily', priority: '0.9' },
  { loc: `${SITE_URL}/return-policy`, changefreq: 'monthly', priority: '0.5' },
  { loc: `${SITE_URL}/shipping-policy`, changefreq: 'monthly', priority: '0.5' },
  { loc: `${SITE_URL}/privacy-policy`, changefreq: 'monthly', priority: '0.4' },
  { loc: `${SITE_URL}/terms-of-service`, changefreq: 'monthly', priority: '0.4' },
  { loc: `${SITE_URL}/contact`, changefreq: 'monthly', priority: '0.5' },
];

const seenCategories = new Set();
for (const cat of featuredCategories) {
  const key = cat.id || cat.handle;
  if (!key || seenCategories.has(key) || !activeCategorySet.has(key)) continue;
  seenCategories.add(key);
  urls.push({
    loc: `${SITE_URL}/collections/${encodeURIComponent(key)}`,
    changefreq: 'weekly',
    priority: '0.85',
    image: cat.image ? toAbsoluteUrl(cat.image) : '',
    title: cat.title,
  });
}

const seenProducts = new Set();
for (const prod of catalogProducts) {
  const slug = prod.handle || prod.id;
  if (!slug || seenProducts.has(slug)) continue;
  seenProducts.add(slug);
  urls.push({
    loc: `${SITE_URL}/product/${encodeURIComponent(slug)}`,
    changefreq: 'weekly',
    priority: '0.8',
    image: prod.image ? toAbsoluteUrl(prod.image) : '',
    title: prod.title,
  });
}

const xmlEntries = urls
  .map((u) => {
    const imgBlock = u.image
      ? `\n    <image:image>\n      <image:loc>${escapeXml(u.image)}</image:loc>${
          u.title ? `\n      <image:title>${escapeXml(u.title)}</image:title>` : ''
        }\n    </image:image>`
      : '';
    return `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>${imgBlock}\n  </url>`;
  })
  .join('\n');

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${xmlEntries}
</urlset>
`;

const outputPath = path.resolve(__dirname, '../public/sitemap.xml');
fs.writeFileSync(outputPath, sitemapXml, 'utf8');
console.log(`Generated sitemap.xml with ${urls.length} URLs at ${outputPath}`);
