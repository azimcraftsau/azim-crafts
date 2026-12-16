import React, { useState, useEffect } from 'react';
import { Star, CheckCircle2, MessageSquarePlus } from 'lucide-react';
import { customerReviews as staticReviews } from '../../data/reviews';
import { WriteReviewModal } from '../modals/WriteReviewModal';
import { getApprovedReviews } from '../../lib/cloudflareService';

export const ReviewsCarousel = ({ autoOpenReview = false, reviewInitialName = '', reviewInitialEmail = '', reviewOrderId = '' }) => {
  const [reviewsList, setReviewsList] = useState(staticReviews);
  const [isTapped, setIsTapped] = useState(false);
  const [isWriteModalOpen, setIsWriteModalOpen] = useState(false);

  // Fetch approved reviews from API
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const apiReviews = await getApprovedReviews();
        if (!cancelled && Array.isArray(apiReviews) && apiReviews.length > 0) {
          // Map API format to display format
          const mapped = apiReviews.map(r => ({
            id: r.id,
            name: r.customer_name,
            location: r.location || 'Verified Buyer',
            rating: r.rating || 5,
            date: r.created_at ? formatDate(r.created_at) : 'Recently',
            orderId: r.order_id || '',
            verified: Boolean(r.order_id),
            title: r.title || 'Great product!',
            comment: r.comment
          }));
          setReviewsList(mapped);
        }
      } catch (e) {
        // Fallback to static reviews
      }
    }
    load();

    // Listen for real-time review updates
    const handler = () => load();
    window.addEventListener('vw_reviews_updated', handler);
    return () => { cancelled = true; window.removeEventListener('vw_reviews_updated', handler); };
  }, []);

  // Auto-open review modal from email link
  useEffect(() => {
    if (autoOpenReview) {
      setIsWriteModalOpen(true);
    }
  }, [autoOpenReview]);

  // Duplicate reviews array to create an uninterrupted seamless infinite loop
  const seamlessReviews = [...reviewsList, ...reviewsList];

  const handleReviewSubmitted = (newReview) => {
    // Don't add to carousel immediately since it's pending approval
    // Just close the modal - the review will appear after admin approves
  };

  // Average rating calculation
  const avgRating = reviewsList.length > 0
    ? (reviewsList.reduce((sum, r) => sum + (r.rating || 5), 0) / reviewsList.length).toFixed(1)
    : '4.9';

  return (
    <section id="reviews-section" className="py-14 md:py-20 bg-[#faf8f5] border-b border-neutral-200/80 font-menu select-none overflow-hidden">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 mb-8 text-center">
        
        {/* Section Title & Verified Overall Score */}
        <span className="text-xs font-bold text-[#ae2828] uppercase tracking-[0.2em] block mb-1">
          Verified Testimonials
        </span>
        <h2 className="font-heading text-2xl md:text-3xl lg:text-4xl font-normal text-neutral-900 tracking-wide mb-3">
          Our Customer Reviews
        </h2>
        
        {/* Trust Score Badge */}
        <div className="inline-flex items-center gap-2.5 bg-white px-4 py-2 rounded-full border border-neutral-200 shadow-2xs">
          <div className="flex text-amber-400">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-4 h-4 fill-amber-400" />
            ))}
          </div>
          <span className="text-xs font-bold text-neutral-800">{avgRating} / 5.0</span>
          <span className="text-xs text-neutral-500">• Based on {reviewsList.length} Customer Reviews</span>
        </div>
      </div>

      {/* Infinite Seamless Rolling Track */}
      <div 
        className="w-full overflow-hidden cursor-pointer"
        onClick={() => setIsTapped(!isTapped)}
      >
        <div className={`animate-marquee-slow flex gap-5 py-3 px-2 ${isTapped ? 'is-paused' : ''}`}>
          {seamlessReviews.map((review, idx) => (
            <div
              key={`${review.id}-${idx}`}
              className="shrink-0 w-[290px] sm:w-[340px] md:w-[360px] bg-white p-6 rounded-2xl border border-neutral-200/90 shadow-2xs hover:shadow-md hover:border-neutral-400 transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                {/* Rating Stars & Date */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex text-amber-400">
                    {[...Array(review.rating || 5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                    ))}
                  </div>
                  <span className="text-xs text-neutral-400">{review.date}</span>
                </div>

                {/* Title (Semantic H3) */}
                <h3 className="font-heading text-sm font-bold text-neutral-900 leading-snug mb-2">
                  "{review.title}"
                </h3>

                {/* Comment */}
                <p className="text-xs text-neutral-600 leading-relaxed italic line-clamp-3">
                  "{review.comment}"
                </p>
              </div>

              {/* Author Info */}
              <div className="mt-5 pt-3 border-t border-neutral-100 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-neutral-900 block">{review.name}</span>
                  <span className="text-[11px] text-neutral-400">{review.location}</span>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>{review.orderId ? 'Verified Buyer' : 'Customer Review'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Write a review CTA (Prominent Discoverable Button) */}
      <div className="mt-10 text-center pt-2">
        <div className="inline-flex flex-col sm:flex-row items-center gap-3 bg-white p-3 sm:px-6 sm:py-3 rounded-2xl sm:rounded-full border border-neutral-200 shadow-2xs">
          <span className="text-xs text-neutral-600 font-medium">
            Have you purchased from us? We'd love to hear your feedback!
          </span>
          <button
            type="button"
            onClick={() => setIsWriteModalOpen(true)}
            className="inline-flex items-center gap-2 bg-[#1b1a1a] hover:bg-[#ae2828] text-white px-5 py-2 rounded-full text-xs font-bold transition-all shadow-xs hover:shadow-md cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>Write a Customer Review</span>
          </button>
        </div>
      </div>

      {/* Write Review Modal */}
      <WriteReviewModal
        isOpen={isWriteModalOpen}
        onClose={() => setIsWriteModalOpen(false)}
        onReviewSubmitted={handleReviewSubmitted}
        initialName={reviewInitialName}
        initialEmail={reviewInitialEmail}
        orderId={reviewOrderId}
      />
    </section>
  );
};

function formatDate(isoString) {
  try {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} week${Math.floor(diffDays / 7) > 1 ? 's' : ''} ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} month${Math.floor(diffDays / 30) > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch (e) {
    return 'Recently';
  }
}
