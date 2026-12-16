import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { allProducts } from '../src/data/products.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_URL = 'https://azimcrafts.com';

const GOOGLE_CATEGORY_MAP = {
  'leather-journals': 'Office Supplies > General Office Supplies > Paper Products > Notebooks & Notepads',
  'vintage-wall-lights': 'Home & Garden > Lighting > Wall Lights',
  'vintage-chandeliers': 'Home & Garden > Lighting > Chandeliers',
  'table-clocks': 'Home & Garden > Decor > Clocks',
  'walking-sticks': 'Health & Beauty > Health Care > Mobility & Accessibility > Walking Canes',
  'vintage-compasses': 'Home & Garden > Decor',
  'cinematic-antiques': 'Arts & Entertainment > Hobbies & Creative Arts > Collectibles',
  'wooden-shields': 'Arts & Entertainment > Hobbies & Creative Arts > Collectibles',
  'vintage-armour': 'Arts & Entertainment > Hobbies & Creative Arts > Collectibles',
  'vintage-gauntlets': 'Arts & Entertainment > Hobbies & Creative Arts > Collectibles',
  'medieval-helmets': 'Arts & Entertainment > Hobbies & Creative Arts > Collectibles',
  'diving-helmets': 'Arts & Entertainment > Hobbies & Creative Arts > Collectibles',
  'fantasy-gothic-armour': 'Arts & Entertainment > Hobbies & Creative Arts > Collectibles',
};

const TARGET_SHIPPING_COUNTRIES = [
  'AU', 'US', 'GB', 'CA',
  'IN',
  'IE', 'DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'AT', 'PT',
  'SE', 'DK', 'FI', 'NO', 'CH', 'PL', 'GR', 'CZ', 'HU', 'RO', 'SK',
];

function escapeXml(str) {
  return String(str ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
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

function cleanText(str, maxLen = 150) {
  const plain = String(str ?? '')
    .replace(/[\u2022•]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= maxLen) return plain;
  return `${plain.slice(0, maxLen - 3).trim()}...`;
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

const itemsXml = catalogProducts
  .filter((p) => p && p.title && Number(p.price) > 0 && p.image)
  .map((p) => {
    const sku = `VTM-${p.productNumber || p.id}`;
    const slug = p.handle || p.id;
    const link = `${SITE_URL}/product/${encodeURIComponent(slug)}`;
    const mainImage = toAbsoluteUrl(p.image);
    const extraImages = (Array.isArray(p.images) ? p.images : [])
      .map(toAbsoluteUrl)
      .filter((img) => img && img !== mainImage)
      .slice(0, 10);

    const priceNum = Number(p.price);
    const regularNum = Number(p.regularPrice);
    const hasSale = !Number.isNaN(regularNum) && regularNum > priceNum;

    const stockQty =
      p.stockQuantity !== undefined
        ? Number(p.stockQuantity)
        : p.stock_quantity !== undefined
          ? Number(p.stock_quantity)
          : 10;
    const availability = !p.isSoldOut && stockQty > 0 ? 'in_stock' : 'out_of_stock';

    const shippingPrice = priceNum >= 100 ? '0.00 USD' : '15.00 USD';
    const googleCategory =
      GOOGLE_CATEGORY_MAP[p.category] || 'Arts & Entertainment > Hobbies & Creative Arts > Collectibles';

    const title = cleanText(p.title, 150);
    const description = cleanText(
      p.description || `${p.title} - Handcrafted by master artisans at Azim Crafts.`,
      4500
    );

    const additionalImageTags = extraImages
      .map((img) => `      <g:additional_image_link>${escapeXml(img)}</g:additional_image_link>`)
      .join('\n');

    const shippingTags = TARGET_SHIPPING_COUNTRIES.map(
      (country) => `      <g:shipping>
        <g:country>${country}</g:country>
        <g:service>Standard International Courier</g:service>
        <g:price>${shippingPrice}</g:price>
      </g:shipping>`
    ).join('\n');

    return `    <item>
      <g:id>${escapeXml(sku)}</g:id>
      <g:title>${escapeXml(title)}</g:title>
      <g:description>${escapeXml(description)}</g:description>
      <g:link>${escapeXml(link)}</g:link>
      <g:image_link>${escapeXml(mainImage)}</g:image_link>
${additionalImageTags ? `${additionalImageTags}\n` : ''}      <g:availability>${availability}</g:availability>
      <g:price>${(hasSale ? regularNum : priceNum).toFixed(2)} USD</g:price>
${hasSale ? `      <g:sale_price>${priceNum.toFixed(2)} USD</g:sale_price>\n` : ''}      <g:brand>${escapeXml(p.vendor || 'Azim Crafts')}</g:brand>
      <g:condition>new</g:condition>
      <g:identifier_exists>no</g:identifier_exists>
      <g:product_type>${escapeXml(p.categoryName || p.category || 'Vintage Collectibles')}</g:product_type>
      <g:google_product_category>${escapeXml(googleCategory)}</g:google_product_category>
${shippingTags}
    </item>`;
  });

const feedXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Azim Crafts - Handcrafted Vintage Collectibles &amp; Heritage Decor</title>
    <link>${SITE_URL}/</link>
    <description>Official Google Merchant Center product feed for Azim Crafts handcrafted collectibles, nautical instruments, medieval armour, and vintage lighting.</description>
${itemsXml.join('\n')}
  </channel>
</rss>
`;

const outputPath = path.resolve(__dirname, '../public/google-shopping.xml');
fs.writeFileSync(outputPath, feedXml, 'utf8');
console.log(`Generated google-shopping.xml with ${itemsXml.length} products at ${outputPath}`);
