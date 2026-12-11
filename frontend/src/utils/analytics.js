// Google Analytics 4 (GA4) helper for Azim Crafts SPA & E-commerce tracking

export const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID || 'G-Y1H74SXKYX';

function isAdminRoute() {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname === '/admin' ||
    window.location.hash.startsWith('#admin')
  );
}

function sendGAEvent(eventName, params = {}) {
  if (typeof window === 'undefined' || isAdminRoute()) return;
  if (typeof window.gtag !== 'function') return;
  try {
    window.gtag('event', eventName, params);
  } catch (err) {
    // Ignore tracking errors (e.g. blocked scripts)
  }
}

export function formatGAItem(itemOrProduct, quantityOverride, selectedSizeOverride) {
  if (!itemOrProduct) return null;
  const prod = itemOrProduct.product && typeof itemOrProduct.product === 'object'
    ? itemOrProduct.product
    : itemOrProduct;

  const qty = Number(quantityOverride ?? itemOrProduct.quantity ?? 1) || 1;
  const size = selectedSizeOverride ?? itemOrProduct.selectedSize ?? null;
  const price = Number(prod.price) || 0;

  const item = {
    item_id: String(prod.id || ''),
    item_name: prod.title || prod.name || 'Azim Crafts Item',
    item_brand: prod.vendor || 'Azim Crafts',
    price,
    quantity: qty,
  };

  if (prod.categoryName || prod.category) {
    item.item_category = prod.categoryName || prod.category;
  }
  if (size) {
    item.item_variant = String(size);
  }

  return item;
}

export function trackPageView({ pagePath, pageTitle }) {
  if (typeof window === 'undefined' || isAdminRoute()) return;
  sendGAEvent('page_view', {
    page_path: pagePath || (window.location.pathname + window.location.hash),
    page_title: pageTitle || document.title,
    page_location: window.location.href,
  });
}

export function trackViewItem(product) {
  const item = formatGAItem(product, 1);
  if (!item) return;
  sendGAEvent('view_item', {
    currency: 'USD',
    value: item.price,
    items: [item],
  });
}

export function trackAddToCart(product, quantity = 1, selectedSize = null) {
  const item = formatGAItem(product, quantity, selectedSize);
  if (!item) return;
  sendGAEvent('add_to_cart', {
    currency: 'USD',
    value: Number((item.price * item.quantity).toFixed(2)),
    items: [item],
  });
}

export function trackRemoveFromCart(cartItem) {
  const item = formatGAItem(cartItem);
  if (!item) return;
  sendGAEvent('remove_from_cart', {
    currency: 'USD',
    value: Number((item.price * item.quantity).toFixed(2)),
    items: [item],
  });
}

export function trackViewCart(cart = [], subtotal = 0) {
  if (!Array.isArray(cart) || cart.length === 0) return;
  const items = cart.map((c) => formatGAItem(c)).filter(Boolean);
  if (items.length === 0) return;
  sendGAEvent('view_cart', {
    currency: 'USD',
    value: Number(subtotal) || 0,
    items,
  });
}

export function trackBeginCheckout(cart = [], finalTotal = 0, appliedCoupon = null) {
  if (!Array.isArray(cart) || cart.length === 0) return;
  const items = cart.map((c) => formatGAItem(c)).filter(Boolean);
  if (items.length === 0) return;
  const params = {
    currency: 'USD',
    value: Number(finalTotal) || 0,
    items,
  };
  if (appliedCoupon?.code) {
    params.coupon = appliedCoupon.code;
  }
  sendGAEvent('begin_checkout', params);
}

export function trackPurchase({ transactionId, value = 0, shipping = 0, coupon = '', items = [] }) {
  if (!transactionId) return;
  const formattedItems = (Array.isArray(items) ? items : [])
    .map((c) => formatGAItem(c))
    .filter(Boolean);

  const params = {
    transaction_id: String(transactionId),
    value: Number(value) || 0,
    shipping: Number(shipping) || 0,
    currency: 'USD',
    items: formattedItems,
  };
  if (coupon) {
    params.coupon = coupon;
  }
  sendGAEvent('purchase', params);
}

export function trackSearch(searchTerm) {
  const term = (searchTerm || '').trim();
  if (!term) return;
  sendGAEvent('search', {
    search_term: term,
  });
}

export function trackGenerateLead(leadSource, extra = {}) {
  sendGAEvent('generate_lead', {
    lead_source: leadSource,
    ...extra,
  });
}
