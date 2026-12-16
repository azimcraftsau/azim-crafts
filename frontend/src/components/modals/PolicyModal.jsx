import React, { useState, useEffect } from 'react';
import { X, ArrowLeft } from 'lucide-react';
import { useCart } from '../../context/CartContext';

const POLICY_TABS = [
  { id: 'refund', label: 'Return & Refund Policy', path: '/return-policy' },
  { id: 'shipping', label: 'Shipping Policy', path: '/shipping-policy' },
  { id: 'privacy', label: 'Privacy Policy', path: '/privacy-policy' },
  { id: 'terms', label: 'Terms of Service', path: '/terms-of-service' },
  { id: 'contact', label: 'Contact Us', path: '/contact' },
];

export function PolicyContent({ activeTab }) {
  return (
    <div className="space-y-6 text-neutral-800 text-xs sm:text-sm leading-relaxed">
      {/* TAB 1: RETURN & REFUND POLICY */}
      {activeTab === 'refund' && (
        <div className="space-y-6">
          {/* Quick Policy Summary for Shoppers & Verification */}
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 sm:p-5">
            <h2 className="text-sm sm:text-base font-bold text-neutral-900 mb-3">
              Return &amp; Refund Policy Overview
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs sm:text-sm">
              <div>
                <dt className="font-semibold text-neutral-900">Return Window:</dt>
                <dd className="text-neutral-700">14 days from the delivery date</dd>
              </div>
              <div>
                <dt className="font-semibold text-neutral-900">Accepted Return Reasons:</dt>
                <dd className="text-neutral-700">Change of mind / unwanted items &amp; defective or damaged items</dd>
              </div>
              <div>
                <dt className="font-semibold text-neutral-900">Return Method:</dt>
                <dd className="text-neutral-700">By mail (trackable courier shipping)</dd>
              </div>
              <div>
                <dt className="font-semibold text-neutral-900">Return Shipping Cost:</dt>
                <dd className="text-neutral-700">Customer responsibility for change of mind; Free for defective or damaged items</dd>
              </div>
              <div>
                <dt className="font-semibold text-neutral-900">Restocking Fee:</dt>
                <dd className="text-neutral-700">No restocking fee ($0)</dd>
              </div>
              <div>
                <dt className="font-semibold text-neutral-900">Refund Processing Time:</dt>
                <dd className="text-neutral-700">3 to 5 business days after receipt &amp; inspection</dd>
              </div>
            </dl>
          </div>

          <div>
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              1. 14-Day Return Window (Change of Mind &amp; Defective Items)
            </h3>
            <p className="text-neutral-700 leading-relaxed mb-2">
              At Azim Crafts, we accept returns and refund requests within <strong>14 days of the recorded delivery date</strong> for both <strong>non-defective (change of mind / buyer&apos;s remorse)</strong> and <strong>defective or damaged</strong> items:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-700">
              <li><strong>Change of Mind &amp; Unwanted Items:</strong> If you are not completely satisfied with your purchase, ordered the wrong size or item, or simply changed your mind, you may return any eligible standard catalog item for a refund or exchange within 14 days of delivery.</li>
              <li><strong>Defective, Damaged, or Incorrect Items:</strong> If your item arrives defective, damaged in transit, or differs from your order, you are entitled to a 100% full refund or an immediate replacement at zero cost to you.</li>
            </ul>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              2. Return Condition &amp; Eligibility Requirements
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-700">
              <li>Items must be <strong>unused, unworn, and in the same new condition</strong> that you received them.</li>
              <li>Items must be returned in their <strong>original packaging</strong> along with all accessories, straps, stands, certificates, and protective wrapping.</li>
              <li>Your return request must be initiated within <strong>14 days</strong> from the recorded delivery date, accompanied by your order number or proof of purchase.</li>
            </ul>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              3. Return Shipping Costs &amp; Restocking Fees
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-700">
              <li><strong>Change of Mind / Non-Defective Returns (Customer Responsibility):</strong> For returns where the item is not defective or damaged (for example, change of mind, unwanted item, or wrong size ordered), the <strong>return shipping cost is the customer&apos;s responsibility</strong>. We recommend using a trackable shipping service. Original outbound shipping fees paid on orders under $100 USD are non-refundable unless the item was defective.</li>
              <li><strong>Defective, Damaged in Transit, or Wrong Item Returns (Free):</strong> If the return is due to our error, a manufacturing defect, or transit damage, <strong>return shipping is completely free</strong>. Contact us within 14 days with clear photos of the item and outer packaging at contact@azimcrafts.com, and we will provide a prepaid return label or reimburse return postage and issue a replacement or full refund.</li>
              <li><strong>Restocking Fee:</strong> We charge <strong>no restocking fee ($0)</strong> on eligible returns.</li>
            </ul>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              4. How to Return by Mail &amp; Return Addresses
            </h3>
            <p className="text-neutral-700 leading-relaxed mb-2">
              All returns are processed <strong>by mail / courier</strong>. Before shipping an item back, please contact our support team at <a href="mailto:contact@azimcrafts.com" className="underline font-semibold text-neutral-900">contact@azimcrafts.com</a> or WhatsApp <strong>+61 483 172 489</strong> with your order number and return reason so we can issue your Return Merchandise Authorization (RMA) and confirm the nearest return address:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-700">
              <li><strong>Manufacturing Foundry &amp; Return Address (India):</strong> Azim Crafts, 155 / 1A Imli Road, Near Pinewood School, Roorkee, Haridwar, Uttarakhand 247667, India</li>
              <li><strong>Australia Store:</strong> Shrin Malik, 42a Chestnut Road, Auburn, 2144, NSW, Australia</li>
              <li><strong>United Kingdom Store:</strong> 01 Oswald Street, Bolton, BL3 4BA, United Kingdom</li>
            </ul>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              5. Exchanges
            </h3>
            <p className="text-neutral-700 leading-relaxed">
              Need a different size or piece? We accept exchanges for unused standard catalog items in original packaging within <strong>14 days of delivery</strong>. Email <a href="mailto:contact@azimcrafts.com" className="underline font-semibold text-neutral-900">contact@azimcrafts.com</a> with your order number to arrange an exchange.
            </p>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              6. Custom Orders &amp; Personalized Items
            </h3>
            <p className="text-neutral-700 leading-relaxed mb-2">
              Custom-commissioned, bespoke dimensions, and custom-engraved items cannot be returned for change of mind, as they are handcrafted to your specifications (with preview photos and videos shared for your approval before dispatch).
            </p>
            <p className="text-neutral-700 leading-relaxed">
              However, if any custom order arrives damaged in transit or with a manufacturing defect, you remain fully covered for repair, replacement, or a full refund at no shipping cost.
            </p>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              7. Refund Inspection &amp; Processing Time
            </h3>
            <p className="text-neutral-700 leading-relaxed">
              Once your return is received and inspected (1 to 2 business days), we will notify you by email. Approved refunds are processed within <strong>3 to 5 business days</strong> back to your <strong>original payment method</strong> (Visa, Mastercard, Amex, Discover, Apple Pay, Google Pay, Stripe, or Bank Transfer).
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: SHIPPING & DELIVERY POLICY */}
      {activeTab === 'shipping' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              1. Worldwide Shipping &amp; Express Couriers
            </h3>
            <p className="text-neutral-700 leading-relaxed">
              We deliver worldwide to over 200 countries through trusted international courier services including DHL Express, FedEx, UPS, and Australia Post.
            </p>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              2. Shipping Rates &amp; Delivery Speeds
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-700">
              <li><strong>Standard Shipping (7–8 Business Days):</strong> Free on orders over $100 USD. For orders under $100 USD, a flat shipping fee of $15 USD applies.</li>
              <li><strong>Express Shipping (3–5 Business Days):</strong> Optional urgent courier delivery (DHL / FedEx / UPS) is available worldwide for $25 USD.</li>
            </ul>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              3. Dispatch &amp; Transit Times
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-700">
              <li><strong>Dispatch:</strong> Standard catalog items ship within 1 to 3 business days.</li>
              <li><strong>Standard Transit:</strong> 7 to 8 business days with door-to-door tracking.</li>
              <li><strong>Express Transit:</strong> 3 to 5 business days priority delivery.</li>
              <li><strong>Custom Orders:</strong> Handcrafting takes approximately 7 to 14 days before dispatch.</li>
            </ul>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              4. Tracking &amp; Transit Insurance
            </h3>
            <p className="text-neutral-700 leading-relaxed">
              Every parcel is shipped with door-to-door tracking and transit insurance. As soon as your order is dispatched, you will receive an email containing your courier tracking number.
            </p>
          </div>
        </div>
      )}

      {/* TAB 3: PRIVACY POLICY */}
      {activeTab === 'privacy' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              1. Information We Collect
            </h3>
            <p className="text-neutral-700 leading-relaxed mb-2">
              We collect only the information necessary to fulfill your order and provide customer service:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-700">
              <li>Name, email address, and telephone number.</li>
              <li>Delivery address for shipping and customs clearance.</li>
              <li>Order details and communication history.</li>
            </ul>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              2. How We Protect Your Information
            </h3>
            <p className="text-neutral-700 leading-relaxed">
              We do not sell, rent, or share your personal information with third-party marketing agencies. Your details are used strictly for order processing, shipping coordination, and customer support.
            </p>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              3. Payment Security
            </h3>
            <p className="text-neutral-700 leading-relaxed">
              All credit card, debit card, Apple Pay, and Google Pay transactions are processed securely through Stripe using 256-bit SSL encryption, or via direct Bank Transfer when selected at checkout. We do not store or have direct access to your card numbers or CVV.
            </p>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              4. Contact
            </h3>
            <p className="text-neutral-700 leading-relaxed">
              If you have any questions regarding our policies or your personal data, contact us at contact@azimcrafts.com or write to Azim Crafts, 155 / 1A Imli Road, Near Pinewood School, Roorkee, Uttarakhand 247667, India.
            </p>
          </div>
        </div>
      )}

      {/* TAB 4: TERMS OF SERVICE */}
      {activeTab === 'terms' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              1. Business Identity &amp; Store Overview
            </h3>
            <p className="text-neutral-700 leading-relaxed">
              This online store (<strong>azimcrafts.com</strong>) is operated by <strong>Azim Crafts</strong>, with our artisan manufacturing workshop at <strong>155 / 1A Imli Road, Near Pinewood School, Roorkee, Uttarakhand 247667, India</strong>, alongside our stores in Australia (Auburn, NSW) and the United Kingdom (Bolton). By accessing or placing an order on our website, you agree to these Terms of Service.
            </p>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              2. Pricing, Currency &amp; Taxes
            </h3>
            <p className="text-neutral-700 leading-relaxed">
              All catalog prices are displayed and charged in <strong>USD ($)</strong> and are inclusive of applicable store taxes. Standard worldwide shipping is free on orders over <strong>$100 USD</strong> and <strong>$15 USD</strong> on orders under $100 USD; optional Express Courier delivery is <strong>$25 USD</strong>.
            </p>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              3. Handcrafted Nature &amp; Custom Orders
            </h3>
            <p className="text-neutral-700 leading-relaxed">
              Each piece is individually handcrafted by master artisans using traditional metalwork, woodworking, and leatherwork techniques; minor natural variations in hammer marks, patina, or leather grain are inherent to handmade goods. Custom-sized or custom-engraved commissions are produced after pre-dispatch photo/video approval.
            </p>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              4. Orders, Shipping &amp; Returns
            </h3>
            <p className="text-neutral-700 leading-relaxed">
              Orders for standard catalog items normally dispatch within 1 to 3 business days with door-to-door courier tracking. Returns, exchanges, and refunds are governed by our <strong>14-Day Return &amp; Refund Policy</strong> (<a href="/return-policy" className="underline font-semibold text-neutral-900">/return-policy</a>).
            </p>
          </div>

          <div className="border-t border-neutral-150 pt-5">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              5. Payments &amp; Security
            </h3>
            <p className="text-neutral-700 leading-relaxed">
              We accept Visa, Mastercard, American Express, Discover, Apple Pay, and Google Pay securely through Stripe, as well as direct Bank Transfer. Full order confirmation and tracking updates are sent to the email provided at checkout.
            </p>
          </div>
        </div>
      )}

      {/* TAB 5: CONTACT US */}
      {activeTab === 'contact' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-2">
              Get in Touch with Azim Crafts
            </h3>
            <p className="text-neutral-700 leading-relaxed">
              We craft and manufacture authentic medieval armour, shields, nautical instruments, leather journals, and wrought iron lighting at our artisan foundry in Roorkee, India, alongside our stores in Australia and the United Kingdom. For product questions, custom sizing, wholesale orders, or return support, reach us directly below:
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 sm:p-5 space-y-3 text-xs sm:text-sm">
            <div>
              <span className="font-bold text-neutral-900 block">Manufacturing Foundry &amp; Workshop (India):</span>
              <span className="text-neutral-700">Azim Crafts, 155 / 1A Imli Road, Near Pinewood School, Roorkee, Uttarakhand 247667, India</span>
            </div>
            <div>
              <span className="font-bold text-neutral-900 block">Customer Support Email:</span>
              <a href="mailto:contact@azimcrafts.com" className="text-neutral-900 underline font-semibold">contact@azimcrafts.com</a>
            </div>
            <div>
              <span className="font-bold text-neutral-900 block">Phone / WhatsApp Support:</span>
              <span className="text-neutral-700">+61 483 172 489 (0483172489)</span>
            </div>
            <div>
              <span className="font-bold text-neutral-900 block">Support Hours:</span>
              <span className="text-neutral-700">Monday – Friday, 9:00 AM – 5:00 PM AEST / GMT (Typical email reply within 24 business hours)</span>
            </div>
          </div>

          <div className="border-t border-neutral-150 pt-5 space-y-2">
            <h3 className="text-sm sm:text-base font-bold text-neutral-900">
              Our Stores
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-700">
              <li><strong>Australia Store:</strong> Shrin Malik, 42a Chestnut Road, Auburn, 2144, NSW, Australia</li>
              <li><strong>United Kingdom Store:</strong> 01 Oswald Street, Bolton, BL3 4BA, United Kingdom</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

export function PolicyPage({ activeTab = 'refund', onSelectTab }) {
  const { navigateTo } = useCart();
  const activeTabObj = POLICY_TABS.find((t) => t.id === activeTab) || POLICY_TABS[0];

  return (
    <div className="bg-[#fcfaf7] min-h-screen font-menu py-8 md:py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="flex items-center gap-2 text-xs text-neutral-500 mb-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('home');
            }}
            className="hover:text-neutral-900 transition-colors cursor-pointer"
          >
            Home
          </a>
          <span>/</span>
          <span className="text-neutral-900 font-semibold">{activeTabObj.label}</span>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 shadow-xs overflow-hidden">
          <div className="px-6 py-6 sm:px-8 border-b border-neutral-200 bg-white">
            <h1 className="font-heading text-2xl sm:text-3xl font-normal text-neutral-900 tracking-wide">
              {activeTabObj.label}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1">
              Azim Crafts &bull; Official Store Policies &amp; Customer Care
            </p>
          </div>

          <div className="flex flex-wrap border-b border-neutral-200 px-6 sm:px-8 gap-x-5 gap-y-0 bg-white">
            {POLICY_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <a
                  key={tab.id}
                  href={tab.path}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectTab?.(tab.id, tab.path);
                  }}
                  className={`py-3 text-xs sm:text-sm font-semibold transition-colors border-b-2 whitespace-nowrap ${
                    isActive
                      ? 'border-neutral-900 text-neutral-900 font-bold'
                      : 'border-transparent text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  {tab.label}
                </a>
              );
            })}
          </div>

          <div className="p-6 sm:p-8">
            <PolicyContent activeTab={activeTab} />
          </div>

          <div className="px-6 py-4 sm:px-8 border-t border-neutral-200 bg-neutral-50 flex items-center justify-between">
            <span className="text-xs text-neutral-500">
              Azim Crafts &bull; Support: contact@azimcrafts.com
            </span>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('home');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Store</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PolicyModal({ isOpen, onClose, initialTab = 'refund' }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const contentRef = React.useRef(null);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [activeTab, isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-xs font-menu animate-fade-in">
      {/* Backdrop */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal Container */}
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-xl overflow-hidden z-10 border border-neutral-200 flex flex-col max-h-[90vh]">
        {/* Clean Header */}
        <div className="shrink-0 px-5 sm:px-6 py-4 sm:py-5 border-b border-neutral-200 flex items-center justify-between bg-white">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-neutral-900 tracking-tight">
              Store Policies &amp; Terms
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Azim Crafts &bull; Return, Shipping, Privacy, Terms &amp; Contact
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-neutral-100 text-neutral-500 hover:text-neutral-900 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Clean Text-Only Tabs */}
        <div className="shrink-0 flex flex-wrap border-b border-neutral-200 px-5 sm:px-6 gap-x-4 sm:gap-x-6 gap-y-0 bg-white">
          {POLICY_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 sm:py-3 text-xs sm:text-sm font-semibold transition-colors border-b-2 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'border-neutral-900 text-neutral-900 font-bold'
                    : 'border-transparent text-neutral-500 hover:text-neutral-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Plain, Clean, Highly Legible Text Content */}
        <div ref={contentRef} className="p-5 sm:p-8 overflow-y-auto flex-1 min-h-0 bg-white">
          <PolicyContent activeTab={activeTab} />
        </div>

        {/* Clean Footer Bar */}
        <div className="shrink-0 px-5 sm:px-6 py-4 border-t border-neutral-200 bg-neutral-50 flex items-center justify-between">
          <span className="text-[11px] text-neutral-500">
            Azim Crafts &bull; Official Store Policy
          </span>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 text-white transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
