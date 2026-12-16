import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { allProducts } from '../data/products';
import { getProducts, getCoupons, getOrders, getStoreSettings, getCategories } from '../lib/cloudflareService';
import { trackAddToCart, trackRemoveFromCart } from '../utils/analytics';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [products, setProducts] = useState(() => {
    try {
      const cached = localStorage.getItem('vw_live_products_v1');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return allProducts;
  });
  const [couponsList, setCouponsList] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(100);
  const [standardShippingFee, setStandardShippingFee] = useState(15);
  const [expressShippingFee, setExpressShippingFee] = useState(25);
  const [shippingMethod, setShippingMethod] = useState('standard'); // 'standard' | 'express'

  const refreshCategories = useCallback(async () => {
    try {
      const cats = await getCategories();
      if (Array.isArray(cats) && cats.length > 0) {
        setCategoriesList(cats);
      }
    } catch (err) {
      console.warn('Failed to refresh categories from DB:', err);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    let lastFocusRefresh = 0;

    const refreshProducts = async () => {
      try {
        const data = await getProducts();
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setProducts(data);
          try {
            localStorage.setItem('vw_live_products_v1', JSON.stringify(data));
          } catch {}
          setQuickViewProductState(current => {
            if (current) {
              const updated = data.find(p => p.id === current.id);
              return updated ? { ...current, ...updated } : current;
            }
            const path = window.location.pathname;
            const hash = window.location.hash;
            if (hash.startsWith('#product-')) {
              const prodId = hash.replace('#product-', '');
              return data.find(p => String(p.id) === String(prodId)) || null;
            }
            if (path.startsWith('/product/') && !hash) {
              const slug = decodeURIComponent(path.replace(/^\/product\//, '').replace(/\/$/, ''));
              return data.find(p => p.handle === slug || String(p.id) === slug) || null;
            }
            return null;
          });
        }
      } catch (err) {
        console.warn('Failed to refresh products from DB:', err);
      }
    };

    const refreshCoupons = async () => {
      try {
        const data = await getCoupons();
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setCouponsList(data);
        }
      } catch (err) {}
    };

    const refreshSettings = async () => {
      try {
        const s = await getStoreSettings();
        if (isMounted && s) {
          if (s.freeShippingThreshold !== undefined && s.freeShippingThreshold !== null) {
            setFreeShippingThreshold(Number(s.freeShippingThreshold));
          }
          if (s.standardShippingFee !== undefined && s.standardShippingFee !== null) {
            setStandardShippingFee(Number(s.standardShippingFee));
          }
          if (s.expressShippingFee !== undefined && s.expressShippingFee !== null) {
            setExpressShippingFee(Number(s.expressShippingFee));
          }
        }
      } catch {}
    };

    const handleFocusRefresh = () => {
      const now = Date.now();
      if (now - lastFocusRefresh < 60000) return;
      lastFocusRefresh = now;
      refreshProducts();
      refreshSettings();
      refreshCategories();
    };

    refreshProducts();
    refreshCoupons();
    refreshSettings();
    refreshCategories();

    window.addEventListener('vw_products_updated', refreshProducts);
    window.addEventListener('vw_coupons_updated', refreshCoupons);
    window.addEventListener('vw_shipping_updated', refreshSettings);
    window.addEventListener('vw_settings_updated', refreshSettings);
    window.addEventListener('vw_categories_updated', refreshCategories);
    window.addEventListener('focus', handleFocusRefresh);

    return () => {
      isMounted = false;
      window.removeEventListener('vw_products_updated', refreshProducts);
      window.removeEventListener('vw_coupons_updated', refreshCoupons);
      window.removeEventListener('vw_shipping_updated', refreshSettings);
      window.removeEventListener('vw_settings_updated', refreshSettings);
      window.removeEventListener('vw_categories_updated', refreshCategories);
      window.removeEventListener('focus', handleFocusRefresh);
    };
  }, []);

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('vw_cart');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(item => {
        if (!item) return null;
        if (item.product && typeof item.product === 'object') {
          return {
            product: {
              ...item.product,
              price: Number(item.product.price) || 0
            },
            quantity: Number(item.quantity) || 1,
            selectedSize: item.selectedSize || null,
            customEngraving: item.customEngraving || null
          };
        }
        return {
          product: {
            id: item.id || 'item-' + Math.random(),
            title: item.title || 'Vintage Item',
            price: Number(item.price) || 0,
            image: item.image || '/vintage-to-modern-logo.png',
            vendor: item.vendor || 'Azim Crafts'
          },
          quantity: Number(item.quantity) || 1,
          selectedSize: item.selectedSize || null,
          customEngraving: item.customEngraving || null
        };
      }).filter(Boolean);
    } catch {
      return [];
    }
  });

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('vw_user') || localStorage.getItem('vw_user_account');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authRedirectAction, setAuthRedirectAction] = useState(null);

  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    try {
      const saved = localStorage.getItem('vw_applied_coupon');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [currentPage, setCurrentPage] = useState('home'); // 'home' | 'cart' | 'checkout' | 'account' | 'all-products'
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProductState] = useState(null);
  const [customQuoteCategory, setCustomQuoteCategory] = useState(null);
  const [activeCategoryCollection, setActiveCategoryCollection] = useState(null);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [policyModalTab, setPolicyModalTab] = useState('refund');
  const [toast, setToast] = useState(null);

  const openPolicy = (tab = 'refund') => {
    setPolicyModalTab(tab);
    if (currentPage === 'policy') {
      const pathMap = {
        shipping: '/shipping-policy',
        privacy: '/privacy-policy',
        terms: '/terms-of-service',
        contact: '/contact',
        refund: '/return-policy',
      };
      const targetPath = pathMap[tab] || '/return-policy';
      window.history.pushState({ page: 'policy', tab }, '', targetPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setIsPolicyModalOpen(true);
  };

  // Debounced cart saving to prevent micro-stutter on rapid item updates (STORE-006)
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem('vw_cart', JSON.stringify(cart));
      } catch (e) {
        console.error(e);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [cart]);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem('vw_user', JSON.stringify(user));
        localStorage.setItem('vw_user_account', JSON.stringify(user));
      } else {
        localStorage.removeItem('vw_user');
        localStorage.removeItem('vw_user_account');
      }
    } catch (e) {
      console.error(e);
    }
  }, [user]);

  // Verify user session validity on startup (Removed insecure list_users call)
  useEffect(() => {
    // Session is maintained locally via localStorage.
    // Real validation happens securely on the backend when orders are placed.
  }, []);

  // Handle URL changes / Mobile Hardware Back Button Navigation
  useEffect(() => {
    const handleLocationChange = () => {
      const hash = window.location.hash;
      const path = window.location.pathname;

      // 1. Handle Product Detail Hash / Clean Path Route
      if (hash.startsWith('#product-')) {
        const prodId = hash.replace('#product-', '');
        const currentProducts = products && products.length > 0 ? products : allProducts;
        const found = currentProducts.find(p => String(p.id) === String(prodId)) || allProducts.find(p => String(p.id) === String(prodId));
        if (found) {
          setQuickViewProductState(found);
        }
      } else if (path.startsWith('/product/') && !hash) {
        const slug = decodeURIComponent(path.replace(/^\/product\//, '').replace(/\/$/, ''));
        const currentProducts = products && products.length > 0 ? products : allProducts;
        const found =
          currentProducts.find(p => p.handle === slug || String(p.id) === slug) ||
          allProducts.find(p => p.handle === slug || String(p.id) === slug);
        if (found) {
          setQuickViewProductState(found);
        } else {
          setQuickViewProductState(null);
        }
      } else {
        setQuickViewProductState(null);
      }

      // 2. Handle Collection Hash / Route
      if (!hash.startsWith('#product-') && !hash.startsWith('#collection-')) {
        setActiveCategoryCollection(null);
      }

      // 3. Handle Page Routing & Category parameters
      if (path === '/checkout' || hash === '#checkout') {
        setCurrentPage('checkout');
        setIsCartOpen(false);
      } else if (path === '/cart' || hash === '#cart') {
        setCurrentPage('cart');
        setIsCartOpen(false);
      } else if (path === '/account/login' || path === '/account' || path === '/reset' || hash.startsWith('#account') || hash.startsWith('#reset')) {
        setCurrentPage('account');
        setIsCartOpen(false);
      } else if (
        path.startsWith('/collections/') ||
        path.startsWith('/products/') ||
        path === '/products' ||
        hash.startsWith('#all-products') ||
        hash === '#products'
      ) {
        setCurrentPage('all-products');
        if (hash.includes('?cat=')) {
          const cat = decodeURIComponent(hash.split('?cat=')[1] || '');
          if (cat) setSelectedCategory(cat);
        } else if (path.startsWith('/collections/')) {
          const cat = decodeURIComponent(path.replace(/^\/collections\//, '').replace(/\/$/, ''));
          setSelectedCategory(cat || 'all');
        } else if (path.startsWith('/products/')) {
          const cat = decodeURIComponent(path.replace(/^\/products\//, '').replace(/\/$/, ''));
          setSelectedCategory(cat || 'all');
        } else {
          setSelectedCategory('all');
        }
        setIsCartOpen(false);
      } else {
        setCurrentPage('home');
      }

      // 4. Dedicated Policy & Contact Page Routes (for Google Merchant Center) & Hash Modals
      if (path === '/return-policy' || path === '/refund-policy') {
        setCurrentPage('policy');
        setPolicyModalTab('refund');
        setIsPolicyModalOpen(false);
        setIsCartOpen(false);
      } else if (path === '/shipping-policy') {
        setCurrentPage('policy');
        setPolicyModalTab('shipping');
        setIsPolicyModalOpen(false);
        setIsCartOpen(false);
      } else if (path === '/privacy-policy') {
        setCurrentPage('policy');
        setPolicyModalTab('privacy');
        setIsPolicyModalOpen(false);
        setIsCartOpen(false);
      } else if (path === '/terms-of-service') {
        setCurrentPage('policy');
        setPolicyModalTab('terms');
        setIsPolicyModalOpen(false);
        setIsCartOpen(false);
      } else if (path === '/contact' || path === '/contact-us') {
        setCurrentPage('policy');
        setPolicyModalTab('contact');
        setIsPolicyModalOpen(false);
        setIsCartOpen(false);
      } else if (hash === '#return-policy' || hash === '#refund-policy') {
        setPolicyModalTab('refund');
        setIsPolicyModalOpen(true);
      } else if (hash === '#shipping-policy') {
        setPolicyModalTab('shipping');
        setIsPolicyModalOpen(true);
      } else if (hash === '#privacy-policy') {
        setPolicyModalTab('privacy');
        setIsPolicyModalOpen(true);
      } else if (hash === '#terms-of-service') {
        setPolicyModalTab('terms');
        setIsPolicyModalOpen(true);
      } else if (hash === '#contact' || hash === '#contact-us') {
        setPolicyModalTab('contact');
        setIsPolicyModalOpen(true);
      }
    };

    handleLocationChange();
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const navigateTo = (page, targetCategory = null) => {
    setCurrentPage(page);
    setQuickViewProductState(null);
    setCustomQuoteCategory(null);
    setActiveCategoryCollection(null);
    setIsCartOpen(false);

    if (page === 'checkout') {
      window.history.pushState({ page: 'checkout' }, '', '/checkout');
    } else if (page === 'cart') {
      window.history.pushState({ page: 'cart' }, '', '/cart');
    } else if (page === 'account') {
      window.history.pushState({ page: 'account' }, '', '/account');
    } else if (page === 'all-products') {
      if (targetCategory && targetCategory !== 'all') {
        setSelectedCategory(targetCategory);
        window.history.pushState({ page: 'all-products', category: targetCategory }, '', `/collections/${targetCategory}`);
      } else {
        setSelectedCategory('all');
        window.history.pushState({ page: 'all-products' }, '', '/products');
      }
    } else {
      window.history.pushState({ page: 'home' }, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCategory = (categoryKey = 'all') => {
    navigateTo('all-products', categoryKey);
  };

  const openCategoryCollection = (collectionOrKey) => {
    if (!collectionOrKey) {
      setActiveCategoryCollection(null);
      return;
    }

    const key = typeof collectionOrKey === 'string' 
      ? collectionOrKey 
      : (collectionOrKey.id || collectionOrKey.categoryKey || collectionOrKey.category || 'all');

    // Alias mapping for backwards compatibility
    const aliasMap = {
      'shields': 'wooden-shields',
      'armour': 'vintage-armour',
      'leather': 'leather-journals',
      'compasses': 'vintage-compasses',
      'divingHelmets': 'diving-helmets',
      'clocks': 'table-clocks',
      'warriors': 'vintage-armour'
    };

    const resolvedKey = aliasMap[key] || key;
    setActiveCategoryCollection(null);
    navigateTo('all-products', resolvedKey);
  };

  const closeCategoryCollection = () => {
    setActiveCategoryCollection(null);
    setQuickViewProductState(null);
    if (window.location.hash.startsWith('#collection-')) {
      window.history.pushState({}, '', window.location.pathname + (currentPage !== 'home' ? `#${currentPage}` : ''));
    }
  };

  const setQuickViewProduct = (product) => {
    if (product) {
      setQuickViewProductState(product);
      const slug = product.handle || product.id;
      window.history.pushState({ product: product.id }, '', `/product/${slug}`);
    } else {
      setQuickViewProductState(null);
      // If closing product while inside a category collection, stay on category collection!
      if (activeCategoryCollection) {
        window.history.pushState({ collection: activeCategoryCollection.id }, '', `/collections/${activeCategoryCollection.id}`);
      } else if (window.location.hash.startsWith('#product-') || window.location.pathname.startsWith('/product/')) {
        const fallbackUrl =
          currentPage === 'all-products'
            ? (selectedCategory && selectedCategory !== 'all' ? `/collections/${selectedCategory}` : '/products')
            : (currentPage !== 'home' ? `/${currentPage}` : '/');
        window.history.pushState({}, '', fallbackUrl);
      }
    }
  };

  const openCustomQuote = (categoryOrData) => {
    if (typeof categoryOrData === 'string') {
      setCustomQuoteCategory({ categoryName: categoryOrData, categoryKey: categoryOrData });
    } else if (categoryOrData && typeof categoryOrData === 'object') {
      const categoryName = categoryOrData.categoryName || categoryOrData.name || categoryOrData.title || 'General';
      const categoryKey = categoryOrData.categoryKey || categoryOrData.category || categoryOrData.key || categoryOrData.id || 'all';
      setCustomQuoteCategory({ ...categoryOrData, categoryName, categoryKey });
    } else {
      setCustomQuoteCategory({ categoryName: 'General Bespoke Commission', categoryKey: 'all' });
    }
  };

  const closeCustomQuote = () => {
    setCustomQuoteCategory(null);
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  const loginUser = (email, name = 'Valued Collector', extra = {}) => {
    const cleanEmail = (email || '').toLowerCase().trim();
    const newUser = {
      id: extra.id || `usr_${Date.now()}`,
      email: cleanEmail,
      name,
      phone: extra.phone || '',
      joinedDate: extra.joinedDate || new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      orders: []
    };
    setUser(newUser);
    try {
      localStorage.setItem('vw_user', JSON.stringify(newUser));
      localStorage.setItem('vw_user_account', JSON.stringify(newUser));
    } catch (e) {}
    showToast(`Welcome back, ${name}! 🎉`);
  };

  const logoutUser = () => {
    setUser(null);
    try {
      localStorage.removeItem('vw_user');
      localStorage.removeItem('vw_user_account');
    } catch (e) {}
    showToast('Logged out successfully.');
  };

  const addToCart = (product, quantity = 1, selectedSize = null, customEngraving = '', options = {}) => {
    const { openCart = true } = options || {};
    const stockQty = product.stockQuantity !== undefined 
      ? Number(product.stockQuantity) 
      : (product.stock_quantity !== undefined ? Number(product.stock_quantity) : 10);
    const isSoldOut = Boolean(product.isSoldOut) || stockQty <= 0;

    if (isSoldOut) {
      showToast(`${product.title} is currently sold out.`, 'error');
      return;
    }

    const effectiveSize = selectedSize || ((product.sizes && product.sizes.length > 0) ? product.sizes[0] : null);
    const cleanEngraving = (customEngraving || '').trim();

    setCart(prevCart => {
      const existing = prevCart.find(
        item => item.product.id === product.id && 
                (item.selectedSize || null) === (effectiveSize || null) &&
                (item.customEngraving || '') === cleanEngraving
      );
      if (existing) {
        const nextQty = Math.min(stockQty, existing.quantity + quantity);
        return prevCart.map(item =>
          item.product.id === product.id && 
          (item.selectedSize || null) === (effectiveSize || null) &&
          (item.customEngraving || '') === cleanEngraving
            ? { ...item, quantity: nextQty }
            : item
        );
      }
      return [...prevCart, { 
        product, 
        quantity: Math.min(stockQty, quantity), 
        selectedSize: effectiveSize,
        customEngraving: cleanEngraving || null
      }];
    });

    const sizeMsg = effectiveSize ? ` (Size: ${effectiveSize})` : '';
    const engMsg = cleanEngraving ? ` [Engraved: "${cleanEngraving}"]` : '';
    showToast(`Added "${product.title}"${sizeMsg}${engMsg} to cart! 🛍️`);
    if (openCart) {
      setIsCartOpen(true);
    }

    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
      try {
        window.fbq('track', 'AddToCart', {
          content_name: product.title,
          content_ids: [product.id],
          content_type: 'product',
          value: Number(product.price) || 0,
          currency: 'USD'
        });
      } catch (e) {}
    }

    trackAddToCart(product, Math.min(stockQty, quantity), effectiveSize);
  };

  const removeFromCart = (productId, selectedSize = undefined, customEngraving = undefined) => {
    const removedItems = cart.filter(item => {
      const prodMatches = item.product.id === productId;
      if (!prodMatches) return false;
      const sizeMatches = selectedSize === undefined || (item.selectedSize || null) === (selectedSize || null);
      const engMatches = customEngraving === undefined || (item.customEngraving || null) === (customEngraving || null);
      return sizeMatches && engMatches;
    });
    removedItems.forEach((item) => trackRemoveFromCart(item));

    setCart(prevCart => prevCart.filter(item => {
      const prodMatches = item.product.id === productId;
      if (!prodMatches) return true;
      const sizeMatches = selectedSize === undefined || (item.selectedSize || null) === (selectedSize || null);
      const engMatches = customEngraving === undefined || (item.customEngraving || null) === (customEngraving || null);
      return !(sizeMatches && engMatches);
    }));
    showToast('Item removed from cart.');
  };

  const updateQuantity = (productId, newQuantity, selectedSize = undefined, customEngraving = undefined) => {
    if (newQuantity <= 0) {
      removeFromCart(productId, selectedSize, customEngraving);
      return;
    }
    setCart(prevCart =>
      prevCart.map(item => {
        const prodMatches = item.product.id === productId;
        if (!prodMatches) return item;
        const sizeMatches = selectedSize === undefined || (item.selectedSize || null) === (selectedSize || null);
        const engMatches = customEngraving === undefined || (item.customEngraving || null) === (customEngraving || null);
        if (!(sizeMatches && engMatches)) return item;
        const prod = item.product || {};
        const stockQty = prod.stockQuantity !== undefined 
          ? Number(prod.stockQuantity) 
          : (prod.stock_quantity !== undefined ? Number(prod.stock_quantity) : 99);
        const cappedQty = Math.min(stockQty, newQuantity);
        return { ...item, quantity: cappedQty };
      })
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const requireAuth = (callbackAction) => {
    if (user) {
      if (typeof callbackAction === 'function') {
        callbackAction();
      }
      return true;
    } else {
      setAuthRedirectAction(() => callbackAction);
      setIsAuthModalOpen(true);
      return false;
    }
  };

  const applyCouponCode = (code) => {
    if (!code) return { success: false, message: 'Please enter a coupon code.' };
    const upper = code.trim().toUpperCase();
    
    const list = couponsList.length > 0 ? couponsList : [
      { code: 'FIRST15', type: 'percentage', value: 15, description: '15% OFF First Order', active: true },
    ];

    const matched = list.find(c => c.code.toUpperCase() === upper);
    if (!matched) {
      showToast(`Invalid coupon code "${code}"`, 'error');
      return { success: false, message: `Invalid coupon code "${code}"` };
    }
    if (!matched.active) {
      showToast(`Coupon "${matched.code}" is expired or inactive.`, 'error');
      return { success: false, message: `Coupon "${matched.code}" is expired or inactive.` };
    }

    // 1. Single-use validation per account / email
    const currentUserEmail = (user?.email || '').toLowerCase().trim();
    const usedKey = 'vw_used_coupons_' + (currentUserEmail || 'guest');
    let usedList = [];
    try {
      usedList = JSON.parse(localStorage.getItem(usedKey) || '[]');
    } catch(e) {}

    if (usedList.includes(upper)) {
      showToast(`Offer "${upper}" has already been used on this account. Each offer can only be used once.`, 'error');
      return { success: false, message: `Offer "${upper}" has already been used on this account.` };
    }

    // 2. Check past orders database
    let pastOrders = [];
    try {
      pastOrders = JSON.parse(localStorage.getItem('vw_admin_orders') || '[]');
    } catch(e) {}

    const userOrders = currentUserEmail 
      ? pastOrders.filter(o => (o.customerEmail || '').toLowerCase().trim() === currentUserEmail)
      : [];

    // If code is FIRST15, verify user has NEVER placed any order
    if (upper === 'FIRST15') {
      const hasOrdered = localStorage.getItem('vw_user_has_ordered') === 'true' || 
                         (currentUserEmail && localStorage.getItem('vw_user_has_ordered_' + currentUserEmail) === 'true') ||
                         userOrders.length > 0;
      if (hasOrdered) {
        showToast('FIRST15 is only valid for your first order. You have already placed an order on this account.', 'error');
        return { success: false, message: 'FIRST15 is only valid for your first order.' };
      }
    }

    // Check if user already used this specific coupon in a past order
    const couponAlreadyUsedInOrder = userOrders.some(o => 
      (o.appliedCoupon && o.appliedCoupon.toUpperCase() === upper) ||
      (o.payment && o.payment.toUpperCase().includes(upper))
    );

    if (couponAlreadyUsedInOrder) {
      showToast(`Coupon "${upper}" has already been applied to a previous order on this account.`, 'error');
      return { success: false, message: `Coupon "${upper}" has already been used on this account.` };
    }

    setAppliedCoupon(matched);
    localStorage.setItem('vw_applied_coupon', JSON.stringify(matched));
    showToast(`🎉 Coupon "${matched.code}" applied! ${matched.type === 'percentage' ? matched.value + '%' : '$' + matched.value} OFF saved.`, 'success');
    return { success: true, coupon: matched };
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    localStorage.removeItem('vw_applied_coupon');
    showToast('Coupon removed.');
  };

  const safeCart = Array.isArray(cart) ? cart.filter(Boolean) : [];
  const totalItems = safeCart.reduce((sum, item) => sum + (Number(item?.quantity) || 1), 0);
  const subtotal = safeCart.reduce((sum, item) => {
    const price = Number(item?.product?.price ?? item?.price ?? 0);
    const qty = Number(item?.quantity) || 1;
    return sum + (price * qty);
  }, 0);
  
  let discountAmount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.type === 'percentage') {
      discountAmount = subtotal * (Number(appliedCoupon.value || 0) / 100);
    } else {
      discountAmount = Math.min(subtotal, Number(appliedCoupon.value || 0));
    }
  }

  const threshold = (freeShippingThreshold !== undefined && freeShippingThreshold !== null && !isNaN(Number(freeShippingThreshold)))
    ? Number(freeShippingThreshold)
    : 100;

  const standardFee = (standardShippingFee !== undefined && standardShippingFee !== null && !isNaN(Number(standardShippingFee)))
    ? Number(standardShippingFee)
    : 15;
  const expressFee = (expressShippingFee !== undefined && expressShippingFee !== null && !isNaN(Number(expressShippingFee)))
    ? Number(expressShippingFee)
    : 25;

  const isStandardFree = totalItems > 0 && (threshold <= 0 || subtotal >= threshold);
  
  // If user chooses Express shipping: flat $25 USD
  // If user chooses Standard shipping: FREE over $100, else $15 USD
  const shippingFee = totalItems > 0
    ? (shippingMethod === 'express' ? expressFee : (isStandardFree ? 0 : standardFee))
    : 0;

  const isFreeShipping = totalItems > 0 && shippingMethod === 'standard' && isStandardFree;
  const finalTotal = Math.max(0, subtotal - discountAmount + shippingFee);

  const freeShippingProgress = threshold <= 0 ? 100 : Math.min(100, (subtotal / threshold) * 100);
  const amountToFreeShipping = threshold <= 0 ? 0 : Math.max(0, threshold - subtotal);

  return (
    <CartContext.Provider
      value={{
        products,
        cart,
        user,
        currentPage,
        isCartOpen,
        isSearchOpen,
        quickViewProduct,
        customQuoteCategory,
        customQuoteProduct: customQuoteCategory,
        activeCategoryCollection,
        toast,
        totalItems,
        subtotal,
        discountAmount,
        finalTotal,
        appliedCoupon,
        isAuthModalOpen,
        authRedirectAction,
        freeShippingThreshold,
        standardShippingFee,
        expressShippingFee: expressFee,
        shippingMethod,
        setShippingMethod,
        isStandardFree,
        isFreeShipping,
        shippingFee,
        freeShippingProgress,
        amountToFreeShipping,
        selectedCategory,
        setSelectedCategory,
        openCategory,
        setIsCartOpen,
        setIsSearchOpen,
        setIsAuthModalOpen,
        setAuthRedirectAction,
        requireAuth,
        setQuickViewProduct,
        openCustomQuote,
        closeCustomQuote,
        openCategoryCollection,
        closeCategoryCollection,
        navigateTo,
        loginUser,
        logoutUser,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        applyCouponCode,
        removeCoupon,
        showToast,
        categories: categoriesList,
        refreshCategories,
        isPolicyModalOpen,
        setIsPolicyModalOpen,
        policyModalTab,
        setPolicyModalTab,
        openPolicy
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
