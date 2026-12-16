// Dynamic SEO meta tags, canonical URLs, Open Graph, and JSON-LD structured data for Azim Crafts

import { featuredCategories } from '../data/categories';

const SITE_URL = 'https://azimcrafts.com';
const DEFAULT_TITLE = 'Azim Crafts | Handcrafted Vintage Collectibles, Nautical & Medieval Decor';
const DEFAULT_DESCRIPTION =
  'Shop authentic handcrafted nautical instruments, brass diving helmets, medieval armour, Viking shields, handmade leather journals & wrought iron lighting. Free worldwide & Australia express shipping over $100 USD.';
const DEFAULT_IMAGE = `${SITE_URL}/logo/logo%20with%20white%20bg.jpg`;

function toAbsoluteUrl(pathOrUrl) {
  if (!pathOrUrl) return DEFAULT_IMAGE;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_URL}${encodeURI(normalized)}`;
}

function cleanDescription(text, maxLen = 158) {
  if (!text || typeof text !== 'string') return DEFAULT_DESCRIPTION;
  const plain = text.replace(/\s+/g, ' ').trim();
  if (!plain) return DEFAULT_DESCRIPTION;
  if (plain.length <= maxLen) return plain;
  return `${plain.slice(0, maxLen - 3).trim()}...`;
}

function upsertMeta(attrName, attrValue, content) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(url) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', url);
}

function setDynamicJsonLd(schemaObj) {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('ld-json-dynamic');
  if (!schemaObj) {
    if (existing) existing.remove();
    return;
  }
  let el = existing;
  if (!el) {
    el = document.createElement('script');
    el.id = 'ld-json-dynamic';
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(schemaObj);
}

export function setAdminSEO() {
  if (typeof document === 'undefined') return;
  document.title = 'Admin Dashboard | Azim Crafts';
  upsertMeta('name', 'robots', 'noindex, nofollow');
  setDynamicJsonLd(null);
}

export function updatePageSEO({ currentPage, selectedCategory, quickViewProduct, categories = [] }) {
  if (typeof document === 'undefined') return;

  let title = DEFAULT_TITLE;
  let description = DEFAULT_DESCRIPTION;
  let canonical = `${SITE_URL}/`;
  let image = DEFAULT_IMAGE;
  let ogType = 'website';
  let robots = 'index, follow, max-image-preview:large';
  let jsonLd = null;

  if (quickViewProduct && (quickViewProduct.id || quickViewProduct.title)) {
    const slug = quickViewProduct.handle || quickViewProduct.id;
    canonical = `${SITE_URL}/product/${slug}`;
    title = `${quickViewProduct.title} | Azim Crafts`;
    description = cleanDescription(
      quickViewProduct.description ||
        `Buy ${quickViewProduct.title} handcrafted by Azim Crafts. Express worldwide shipping available.`
    );
    image = toAbsoluteUrl(quickViewProduct.image || (quickViewProduct.images && quickViewProduct.images[0]));
    ogType = 'product';

    const priceNum = Number(quickViewProduct.price) || 0;
    const stockQty =
      quickViewProduct.stockQuantity !== undefined
        ? Number(quickViewProduct.stockQuantity)
        : quickViewProduct.stock_quantity !== undefined
          ? Number(quickViewProduct.stock_quantity)
          : 10;
    const inStock = !quickViewProduct.isSoldOut && stockQty > 0;
    const categoryLabel = quickViewProduct.categoryName || quickViewProduct.category || 'Vintage Collectibles';
    const categorySlug = quickViewProduct.category || 'all';

    const productSchema = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: quickViewProduct.title,
      image: Array.isArray(quickViewProduct.images) && quickViewProduct.images.length > 0
        ? quickViewProduct.images.map(toAbsoluteUrl)
        : [image],
      description,
      sku: `VTM-${quickViewProduct.productNumber || quickViewProduct.id}`,
      brand: {
        '@type': 'Brand',
        name: quickViewProduct.vendor || 'Azim Crafts',
      },
      category: categoryLabel,
      offers: {
        '@type': 'Offer',
        url: canonical,
        priceCurrency: quickViewProduct.currency || 'USD',
        price: priceNum.toFixed(2),
        availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition',
      },
    };

    if (Number(quickViewProduct.reviewsCount) > 0) {
      productSchema.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: String(Number(quickViewProduct.rating) || 5),
        reviewCount: String(Number(quickViewProduct.reviewsCount)),
      };
    }

    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        productSchema,
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: categoryLabel,
              item: categorySlug !== 'all' ? `${SITE_URL}/collections/${categorySlug}` : `${SITE_URL}/products`,
            },
            { '@type': 'ListItem', position: 3, name: quickViewProduct.title, item: canonical },
          ],
        },
      ],
    };
  } else if (currentPage === 'all-products') {
    const mergedCats = [...featuredCategories, ...(Array.isArray(categories) ? categories : [])];
    const matchedCat =
      selectedCategory && selectedCategory !== 'all'
        ? mergedCats.find((c) => (c.id || c.key || c.handle) === selectedCategory)
        : null;

    if (matchedCat) {
      const catTitle = matchedCat.title || matchedCat.name || selectedCategory;
      canonical = `${SITE_URL}/collections/${selectedCategory}`;
      title = `${catTitle} | Handcrafted Collectibles | Azim Crafts`;
      description = `Shop authentic handcrafted ${catTitle} by Azim Crafts. Museum-grade craftsmanship with fast express shipping across Australia, USA, UK & worldwide.`;
      if (matchedCat.image) image = toAbsoluteUrl(matchedCat.image);

      jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: catTitle,
            description,
            url: canonical,
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
              { '@type': 'ListItem', position: 2, name: catTitle, item: canonical },
            ],
          },
        ],
      };
    } else {
      canonical = `${SITE_URL}/products`;
      title = 'All Handcrafted Vintage Collectibles & Decor | Azim Crafts';
      description =
        'Browse our complete catalog of handcrafted brass diving helmets, medieval armour, Viking shields, leather journals, vintage wall lights & nautical compasses.';
    }
  } else if (currentPage === 'cart') {
    canonical = `${SITE_URL}/cart`;
    title = 'Your Shopping Cart | Azim Crafts';
    robots = 'noindex, nofollow';
  } else if (currentPage === 'checkout') {
    canonical = `${SITE_URL}/checkout`;
    title = 'Secure Checkout | Azim Crafts';
    robots = 'noindex, nofollow';
  } else if (currentPage === 'account') {
    canonical = `${SITE_URL}/account`;
    title = 'Customer Account & Order Tracking | Azim Crafts';
    robots = 'noindex, nofollow';
  } else if (typeof window !== 'undefined') {
    const p = window.location.pathname;
    if (p === '/return-policy' || p === '/refund-policy') {
      canonical = `${SITE_URL}${p}`;
      title = 'Return & Refund Policy | Azim Crafts';
      description = '14-day return and full refund policy for change of mind, unwanted, or defective items at Azim Crafts.';
    } else if (p === '/shipping-policy') {
      canonical = `${SITE_URL}/shipping-policy`;
      title = 'Shipping & Delivery Policy | Azim Crafts';
      description = 'Free worldwide standard shipping over $100 USD and express DHL/FedEx delivery from Azim Crafts.';
    } else if (p === '/privacy-policy') {
      canonical = `${SITE_URL}/privacy-policy`;
      title = 'Privacy Policy | Azim Crafts';
      description = 'Privacy policy and data protection standards for Azim Crafts online store.';
    } else if (p === '/terms-of-service') {
      canonical = `${SITE_URL}/terms-of-service`;
      title = 'Terms of Service | Azim Crafts';
      description = 'Terms of service, pricing, handcrafted product policies, and buyer terms for Azim Crafts.';
    } else if (p === '/contact' || p === '/contact-us') {
      canonical = `${SITE_URL}/contact`;
      title = 'Contact Us | Azim Crafts';
      description = 'Contact Azim Crafts headquarters in Roorkee, India, or our regional hubs in Australia and the UK for support, custom orders, and returns.';
    }
  }

  document.title = title;
  upsertCanonical(canonical);
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'robots', robots);

  upsertMeta('property', 'og:type', ogType);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonical);
  upsertMeta('property', 'og:image', image);

  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', image);

  setDynamicJsonLd(jsonLd);
}
