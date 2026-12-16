import React, { lazy, Suspense } from 'react';
import { CartProvider, useCart } from './context/CartContext';

const AdminApp = lazy(() => import('./admin/AdminApp'));
const CartDrawer = lazy(() => import('./components/modals/CartDrawer').then(m => ({ default: m.CartDrawer })));
const SearchModal = lazy(() => import('./components/modals/SearchModal').then(m => ({ default: m.SearchModal })));
const QuickViewModal = lazy(() => import('./components/product/QuickViewModal').then(m => ({ default: m.QuickViewModal })));
const CustomQuoteModal = lazy(() => import('./components/modals/CustomQuoteModal').then(m => ({ default: m.CustomQuoteModal })));
const WelcomeOfferModal = lazy(() => import('./components/modals/WelcomeOfferModal').then(m => ({ default: m.WelcomeOfferModal })));
const AuthModal = lazy(() => import('./components/modals/AuthModal').then(m => ({ default: m.AuthModal })));
const ChatWidget = lazy(() => import('./components/layout/ChatWidget').then(m => ({ default: m.ChatWidget })));
const CartPage = lazy(() => import('./pages/CartPage').then(m => ({ default: m.CartPage })));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage').then(m => ({ default: m.CheckoutPage })));
const AccountPage = lazy(() => import('./pages/AccountPage').then(m => ({ default: m.AccountPage })));
const AllProductsPage = lazy(() => import('./pages/AllProductsPage').then(m => ({ default: m.AllProductsPage })));

import { AnnouncementBar } from './components/layout/AnnouncementBar';
import { Header } from './components/layout/Header';
import { HeroSlider } from './components/home/HeroSlider';
import { CategoryProductSection } from './components/home/CategoryProductSection';
import { CollectionCategories } from './components/home/CollectionCategories';
import { AwardsSection } from './components/home/AwardsSection';
import { ReviewsCarousel } from './components/home/ReviewsCarousel';
import { AboutUsSection } from './components/home/AboutUsSection';
import { NewsletterSection } from './components/home/NewsletterSection';
import { Footer } from './components/layout/Footer';
import { Toast } from './components/modals/Toast';
import { PolicyModal, PolicyPage } from './components/modals/PolicyModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { trackPageView } from './utils/analytics';
import { updatePageSEO, setAdminSEO } from './utils/seo';

const PageFallback = () => (
  <div className="min-h-[55vh] flex items-center justify-center bg-white">
    <div className="w-8 h-8 border-2 border-[#c8924b] border-t-transparent rounded-full animate-spin" />
  </div>
);

function AppContent() {
  const { currentPage, selectedCategory, quickViewProduct, categories, isPolicyModalOpen, setIsPolicyModalOpen, policyModalTab, setPolicyModalTab } = useCart();

  // Keep document title, meta tags, canonical URL & JSON-LD synced with current view
  React.useEffect(() => {
    const timer = setTimeout(() => {
      updatePageSEO({ currentPage, selectedCategory, quickViewProduct, categories });
    }, 50);
    return () => clearTimeout(timer);
  }, [currentPage, selectedCategory, quickViewProduct?.id, categories, policyModalTab]);

  // Track SPA virtual page views for Google Analytics 4
  React.useEffect(() => {
    const timer = setTimeout(() => {
      let pagePath = '/';
      let pageTitle = 'Vintage Collectibles & Handcrafted Heritage | Azim Crafts';

      if (quickViewProduct?.id) {
        pagePath = `/product/${quickViewProduct.handle || quickViewProduct.id}`;
        pageTitle = `${quickViewProduct.title || 'Product'} | Azim Crafts`;
      } else if (currentPage === 'checkout') {
        pagePath = '/checkout';
        pageTitle = 'Secure Checkout | Azim Crafts';
      } else if (currentPage === 'cart') {
        pagePath = '/cart';
        pageTitle = 'Your Shopping Cart | Azim Crafts';
      } else if (currentPage === 'account') {
        pagePath = '/account';
        pageTitle = 'Customer Account & Order Tracking | Azim Crafts';
      } else if (currentPage === 'all-products') {
        pagePath = selectedCategory && selectedCategory !== 'all'
          ? `/collections/${selectedCategory}`
          : '/products';
        pageTitle = selectedCategory && selectedCategory !== 'all'
          ? `${selectedCategory} | Azim Crafts`
          : 'All Handcrafted Vintage Collectibles & Decor | Azim Crafts';
      } else if (currentPage === 'policy') {
        pagePath = window.location.pathname || '/return-policy';
        pageTitle = document.title;
      }

      trackPageView({ pagePath, pageTitle });
    }, 50);

    return () => clearTimeout(timer);
  }, [currentPage, selectedCategory, quickViewProduct?.id]);

  // Detect write_review=true URL param from delivery email
  const [reviewParams, setReviewParams] = React.useState({ autoOpen: false, name: '', email: '', orderId: '' });

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('write_review') === 'true') {
      setReviewParams({
        autoOpen: true,
        name: params.get('name') || '',
        email: params.get('email') || '',
        orderId: params.get('order_id') || ''
      });
      // Scroll to reviews section after a short delay
      setTimeout(() => {
        const el = document.getElementById('reviews-section');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 500);
      // Clean URL without reload
      const cleanUrl = window.location.origin + window.location.pathname + (window.location.hash || '');
      window.history.replaceState({}, '', cleanUrl);
    }
  }, []);

  // Distraction-Free Dedicated Checkout Page matching screenshot
  if (currentPage === 'checkout') {
    return (
      <ErrorBoundary
        title="Checkout Encountered a Temporary Error"
        description="We could not load the checkout page. Your cart items are saved and completely safe."
      >
        <div className="min-h-screen bg-white text-[#131313]">
          <Suspense fallback={<PageFallback />}>
            <CheckoutPage />
          </Suspense>
          <Toast />
          <Suspense fallback={null}>
            <PolicyModal
              isOpen={isPolicyModalOpen}
              onClose={() => setIsPolicyModalOpen(false)}
              initialTab={policyModalTab}
            />
          </Suspense>
        </div>
      </ErrorBoundary>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#131313]">
      {/* Top Banner */}
      <AnnouncementBar />

      {/* Main Single-Line Header */}
      <Header />

      {/* Main Page Routing */}
      {currentPage === 'cart' ? (
        <main id="MainContent" className="flex-1">
          <Suspense fallback={<PageFallback />}>
            <CartPage />
          </Suspense>
        </main>
      ) : currentPage === 'account' ? (
        <main id="MainContent" className="flex-1">
          <Suspense fallback={<PageFallback />}>
            <AccountPage />
          </Suspense>
        </main>
      ) : currentPage === 'policy' ? (
        <main id="MainContent" className="flex-1">
          <PolicyPage
            activeTab={policyModalTab}
            onSelectTab={(tabId, targetPath) => {
              setPolicyModalTab(tabId);
              if (targetPath && window.location.pathname !== targetPath) {
                window.history.pushState({ page: 'policy', tab: tabId }, '', targetPath);
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </main>
      ) : currentPage === 'all-products' ? (
        <main id="MainContent" className="flex-1">
          <Suspense fallback={<PageFallback />}>
            <AllProductsPage />
          </Suspense>
        </main>
      ) : (
        <main id="MainContent" className="flex-1 focus:none">
          {/* 1. Hero 3-Panel Cinematic Banner */}
          <HeroSlider />

          {/* 2. Explore Signature Categories Carousel (Vintage Collection) */}
          <CollectionCategories />

          {/* 1. Cinematic Antiques & Lore */}
          <CategoryProductSection
            id="cinematic-antiques"
            categoryKey="cinematic-antiques"
            tag="ICONIC MOVIE & HISTORICAL ARTIFACTS"
            title="Cinematic Antiques & Lore"
            subtitle="Legendary battle props, Thor Mjolnir war hammer & handcrafted hero round shields"
            featuredProductIds={[
              'product-1797414565529',
              'product-1',
              'product-2',
              'product-1794051264909'
            ]}
            bgColor="bg-white"
          />

          {/* 2. Handmade Leather Journals */}
          <CategoryProductSection
            id="leather-journals"
            categoryKey="leather-journals"
            tag="ANTIQUE DECKLE-EDGE COTTON PAPER"
            title="Handmade Leather Journals"
            subtitle="Embossed genuine buffalo leather grimoires, travel diaries & artist sketchbooks"
            bgColor="bg-[#fbfaf8]"
          />

          {/* 3. Vintage Armour & Suits */}
          <CategoryProductSection
            id="vintage-armour"
            categoryKey="vintage-armour"
            tag="16TH-CENTURY ARTICULATION & SUITS"
            title="Vintage Armour & Suits"
            subtitle="Full body knight plate armour suits, chainmail, articulated pauldrons & sabatons"
            bgColor="bg-[#fbfaf8]"
          />

          {/* 4. Wooden Shields */}
          <CategoryProductSection
            id="wooden-shields"
            categoryKey="wooden-shields"
            tag="HAND-CARVED NORSE & BATTLE SHIELDS"
            title="Wooden Shields"
            subtitle="Authentic solid wood round shields with metal rim, steel umbo & hand-painted knotwork"
            featuredProductIds={['product-5', 'product-35', 'product-47', 'product-74']}
            bgColor="bg-white"
          />

          {/* 5. Vintage Wall Lights */}
          <CategoryProductSection
            id="vintage-wall-lights"
            categoryKey="vintage-wall-lights"
            tag="HAND-FORGED WROUGHT IRON LIGHTING"
            title="Vintage Wall Lights"
            subtitle="Gothic wrought iron wall sconces, industrial pipe lamps & torch light candle sconces"
            bgColor="bg-[#fbfaf8]"
          />

          {/* 6. Vintage Chandeliers */}
          <CategoryProductSection
            id="vintage-chandeliers"
            categoryKey="vintage-chandeliers"
            tag="MEDIEVAL & INDUSTRIAL CEILING LIGHTS"
            title="Vintage Chandeliers"
            subtitle="Grand Gothic wrought iron chandeliers, rustic wagon wheel & farmhouse ring pendants"
            bgColor="bg-white"
          />

          {/* 7. Fantasy & Gothic Armour Suit */}
          <CategoryProductSection
            id="fantasy-gothic-armour"
            categoryKey="fantasy-gothic-armour"
            tag="DARK LORD & FANTASY STEEL ARMOUR"
            title="Fantasy & Gothic Armour Suit"
            subtitle="Witch-King of Angmar & Lord Sauron dark gothic full body steel costumes"
            bgColor="bg-[#fbfaf8]"
          />

          {/* 8. Vintage Medieval Helmets */}
          <CategoryProductSection
            id="medieval-helmets"
            categoryKey="medieval-helmets"
            tag="HAND-FORGED 18-GAUGE STEEL"
            title="Vintage Medieval & Spartan Helmets"
            subtitle="Authentic wearable Spartan centurions, Crusader knights & miniature desk helmets"
            bgColor="bg-white"
          />

          {/* 9. Vintage Diving Helmets */}
          <CategoryProductSection
            id="diving-helmets"
            categoryKey="diving-helmets"
            tag="MARITIME DEEP SEA EXPLORATION"
            title="Vintage Diving Helmets"
            subtitle="Solid copper & brass US Navy Mark V master replica diving helmets"
            bgColor="bg-[#fbfaf8]"
          />

          {/* 10. Vintage Gauntlets */}
          <CategoryProductSection
            id="vintage-gauntlets"
            categoryKey="vintage-gauntlets"
            tag="ARTICULATED STEEL HAND ARMOUR"
            title="Vintage Gauntlets"
            subtitle="Hand-formed 18-gauge articulated steel combat gloves & dragon scale knight gauntlets"
            bgColor="bg-white"
          />

          {/* 11. Vintage Compasses & Sextants */}
          <CategoryProductSection
            id="vintage-compasses"
            categoryKey="vintage-compasses"
            tag="AUTHENTIC NAVIGATIONAL INSTRUMENTS"
            title="Vintage Compasses & Sextants"
            subtitle="Calibrated solid brass maritime compasses, sundials & teakwood heirloom boxes"
            bgColor="bg-[#fbfaf8]"
          />

          {/* 12. Vintage Table & Wall Clocks */}
          <CategoryProductSection
            id="table-clocks"
            categoryKey="table-clocks"
            tag="VICTORIAN DESK & WALL TIMEPIECES"
            title="Vintage Table & Wall Clocks"
            subtitle="Handcrafted brass tabletop clocks, Australian Penny coin faces & vintage timepieces"
            bgColor="bg-white"
          />

          {/* 13. Walking Sticks & Brolly Stand */}
          <CategoryProductSection
            id="walking-sticks"
            categoryKey="walking-sticks"
            tag="GENTLEMAN'S VICTORIAN WALKING CANES"
            title="Walking Sticks & Brolly Stand"
            subtitle="Solid hardwood canes with solid brass handles & vintage umbrella display stands"
            bgColor="bg-[#fbfaf8]"
          />

          {/* 12. Awards & Recognitions with Verify Modal */}
          <AwardsSection />

          {/* 13. Customer Reviews Carousel */}
          <ReviewsCarousel
            autoOpenReview={reviewParams.autoOpen}
            reviewInitialName={reviewParams.name}
            reviewInitialEmail={reviewParams.email}
            reviewOrderId={reviewParams.orderId}
          />

          {/* 14. About Us Dual Column Story */}
          <AboutUsSection />

          {/* 15. Newsletter Signup */}
          <NewsletterSection />
        </main>
      )}

      {/* Comprehensive Footer */}
      <Footer />

      {/* Global Interactive Modals & Drawers */}
      <Suspense fallback={null}>
        <CartDrawer />
        <AuthModal />
        <SearchModal />
        <QuickViewModal />
        <CustomQuoteModal />
        <WelcomeOfferModal />
        <PolicyModal
          isOpen={isPolicyModalOpen}
          onClose={() => setIsPolicyModalOpen(false)}
          initialTab={policyModalTab}
        />
        <ChatWidget />
      </Suspense>
      <Toast />
    </div>
  );
}

export function App() {
  const [currentHash, setCurrentHash] = React.useState(() => window.location.hash);
  const [currentPath, setCurrentPath] = React.useState(() => window.location.pathname);

  React.useEffect(() => {
    const handleRoute = () => {
      setCurrentHash(window.location.hash);
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('hashchange', handleRoute);
    window.addEventListener('popstate', handleRoute);
    return () => {
      window.removeEventListener('hashchange', handleRoute);
      window.removeEventListener('popstate', handleRoute);
    };
  }, []);

  const isAdmin =
    currentHash === '#admin' ||
    currentHash.startsWith('#admin/') ||
    currentPath === '/admin';

  React.useEffect(() => {
    if (isAdmin) {
      setAdminSEO();
    }
  }, [isAdmin]);

  if (isAdmin) {
    return (
      <Suspense fallback={
        <div className="min-h-screen bg-[#0f1117] flex items-center justify-center text-white text-lg tracking-widest">
          Loading Admin...
        </div>
      }>
        <AdminApp />
      </Suspense>
    );
  }

  return (
    <ErrorBoundary>
      <CartProvider>
        <AppContent />
      </CartProvider>
    </ErrorBoundary>
  );
}

export default App;
