import React, { useMemo, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  ChevronLeft,
  Heart,
  MessageCircle,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { db, formatDate, formatINR, handleFirestoreError, OperationType } from '../lib/firebase';
import { SmartImg } from '../components/SmartImg';
import { ProductCard } from '../components/ProductCard';

interface PdpProps {
  slug: string;
}

export const ProductDetailPage: React.FC<PdpProps> = ({ slug }) => {
  const {
    products,
    reviews,
    refreshCatalogue,
    navigate,
    addToCart,
    wishlistIds,
    toggleWishlist,
    user,
    signInWithGoogle,
    settings,
    showToast,
    isUsingFallbackCatalogue,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug) || null,
    [products, slug]
  );

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [pincode, setPincode] = useState('');
  const [pinLoading, setPinLoading] = useState(false);
  const [pinResult, setPinResult] = useState<{
    serviceable: boolean;
    etaDays: string;
    codAvailable: boolean;
    zone: string;
  } | null>(null);
  const [pinError, setPinError] = useState('');

  // Review form state
  const [rating, setRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-serif text-4xl text-[#2A1810] mb-3">Saree Not Found</h1>
        <p className="text-sm text-[#6E5A4F] mb-6">
          This drape may have moved or sold out from our current loom lot.
        </p>
        <button
          onClick={() => navigate('/shop')}
          className="px-6 py-3 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer"
        >
          Back to Catalogue
        </button>
      </div>
    );
  }

  const activePrice = product.offerPrice > 0 ? product.offerPrice : product.sellingPrice;
  const hasDiscount = product.offerPrice > 0 && product.offerPrice < product.sellingPrice;
  const isWishlisted = wishlistIds.includes(product.id);
  const gallery = product.images?.length ? product.images : [''];
  const productReviews = reviews.filter((r) => r.productId === product.id);
  const relatedProducts = products
    .filter((p) => p.id !== product.id && (p.categoryId === product.categoryId || p.occasion === product.occasion))
    .slice(0, 4);

  const handlePinCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    setPinResult(null);
    const clean = pincode.trim();
    if (!/^[1-9][0-9]{5}$/.test(clean)) {
      setPinError('Enter a valid 6-digit Indian PIN code.');
      return;
    }
    setPinLoading(true);
    try {
      const res = await fetch('/api/pincode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pincode: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPinError(data.error || 'Could not check delivery availability.');
        return;
      }
      setPinResult(data);
    } catch {
      setPinError('Unable to check PIN code right now.');
    } finally {
      setPinLoading(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) {
      showToast('Please sign in with Google to submit a review.', 'info');
      return;
    }
    if (isUsingFallbackCatalogue) {
      showToast('Reviews unlock once the live catalogue is published in Admin.', 'info');
      return;
    }
    if (revTitle.trim().length < 2 || revComment.trim().length < 5) {
      showToast('Please write a short title and review comment.', 'error');
      return;
    }
    setRevSubmitting(true);
    try {
      await addDoc(collection(db, 'reviews'), {
        productId: product.id,
        productName: product.name,
        userId: user.uid,
        customerName: (user.displayName || 'Customer').slice(0, 120),
        rating,
        title: revTitle.trim().slice(0, 120),
        comment: revComment.trim().slice(0, 1000),
        isApproved: true,
        createdAt: serverTimestamp(),
      });
      setRevTitle('');
      setRevComment('');
      setRating(5);
      showToast('Thank you — your review has been published.', 'success');
      await refreshCatalogue();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'reviews');
    } finally {
      setRevSubmitting(false);
    }
  };

  const whatsappText = encodeURIComponent(
    `Hello Ushodaya Handlooms, I would like to enquire about "${product.name}" (SKU: ${product.sku}, Price: ${formatINR(activePrice)}).`
  );
  const whatsappUrl = `https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}?text=${whatsappText}`;

  const specs = [
    ['Category', product.categoryName],
    ['Saree Type', product.sareeType],
    ['Fabric Details', product.fabricDetails],
    ['Weave / Silk Type', product.silkType],
    ['Handloom Details', product.handloomDetails],
    ['Colour', product.colour],
    ['Border Details', product.borderDetails],
    ['Zari Details', product.zariDetails],
    ['Pallu Details', product.palluDetails],
    ['Blouse Piece', product.blouseDetails],
    ['Length', product.sareeLength],
    ['Care Instructions', product.careInstructions],
  ];

  return (
    <div className="bg-[#FAF6F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => navigate('/shop')}
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#6E5A4F] hover:text-[#2A1810] mb-6 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Shop
        </button>

        {/* Contiguous Purchase Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Sticky Gallery */}
          <div className="lg:col-span-6 lg:sticky lg:top-28 space-y-4">
            <div className="aspect-[3/4] bg-[#F3ECE1] border border-[#E8DDD0] overflow-hidden">
              <SmartImg
                src={gallery[selectedImageIdx]}
                alt={`${product.name} view ${selectedImageIdx + 1}`}
                fallbackLabel={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            {gallery.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {gallery.map((img, i) => (
                  <button
                    key={`${img}-${i}`}
                    onClick={() => setSelectedImageIdx(i)}
                    className={`aspect-[3/4] overflow-hidden border transition-colors cursor-pointer ${
                      i === selectedImageIdx ? 'border-[#2A1810]' : 'border-[#E8DDD0] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <SmartImg src={img} alt={`Thumbnail ${i + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Purchase Panel */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="text-xs uppercase tracking-[0.14em] text-[#6E5A4F] mb-2">
                {product.categoryName} · <span className="font-mono">{product.sku}</span>
              </div>
              <h1 className="font-serif text-4xl sm:text-5xl text-[#2A1810] leading-tight mb-4">
                {product.name}
              </h1>
              <div className="flex items-baseline gap-3 tabular-nums mb-2">
                <span className="text-3xl font-semibold text-[#2A1810]">{formatINR(activePrice)}</span>
                {hasDiscount && (
                  <>
                    <span className="text-base text-[#6E5A4F] line-through">
                      {formatINR(product.sellingPrice)}
                    </span>
                    <span className="text-sm font-medium text-[#8E6526]">
                      {product.discountPercent}% off
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-[#6E5A4F]">
                Inclusive of all taxes ·{' '}
                <span className={product.stockQuantity > 0 ? 'text-[#2E5A38] font-medium' : 'text-red-700 font-medium'}>
                  {product.stockQuantity > 0
                    ? `${product.stockQuantity} available direct from loom`
                    : 'Currently out of stock'}
                </span>
              </p>
            </div>

            <p className="text-sm sm:text-base text-[#3E2418] leading-relaxed border-t border-[#E8DDD0] pt-5">
              {product.description}
            </p>

            {/* Actions */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-[#E8DDD0] bg-white">
                  <button
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-11 h-12 text-[#2A1810] hover:bg-[#F3ECE1] cursor-pointer"
                  >
                    −
                  </button>
                  <span className="w-11 text-center text-sm font-medium tabular-nums">{qty}</span>
                  <button
                    onClick={() => setQty((q) => Math.min(Math.max(1, product.stockQuantity), q + 1))}
                    className="w-11 h-12 text-[#2A1810] hover:bg-[#F3ECE1] cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <button
                  onClick={() => addToCart(product, qty, true)}
                  disabled={product.stockQuantity === 0}
                  className="flex-1 h-12 bg-[#2A1810] hover:bg-[#3E2418] text-[#FAF6F0] text-xs font-medium uppercase tracking-[0.14em] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {product.stockQuantity === 0 ? 'Sold Out' : 'Add to Bag'}
                </button>

                <button
                  onClick={() => void toggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                  className="w-12 h-12 border border-[#E8DDD0] bg-white flex items-center justify-center text-[#2A1810] hover:border-[#B88A44] cursor-pointer"
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#8E6526] text-[#8E6526]' : ''}`} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    addToCart(product, qty, false);
                    navigate('/checkout');
                  }}
                  disabled={product.stockQuantity === 0}
                  className="h-11 bg-[#B88A44] hover:bg-[#9E7535] text-[#2A1810] text-xs font-semibold uppercase tracking-[0.14em] disabled:opacity-50 cursor-pointer"
                >
                  Buy Now
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-11 border border-[#2A1810] text-[#2A1810] hover:bg-[#F3ECE1] text-xs font-medium uppercase tracking-[0.12em] flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Enquiry
                </a>
              </div>
            </div>

            {/* Delivery PIN Code Checker */}
            <div className="bg-white border border-[#E8DDD0] p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#2A1810] font-medium">
                <Truck className="w-4 h-4 text-[#8E6526]" />
                Check Delivery Availability
              </div>
              <form onSubmit={handlePinCheck} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit PIN code"
                  className="flex-1 border border-[#E8DDD0] px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#B88A44]"
                />
                <button
                  type="submit"
                  disabled={pinLoading}
                  className="px-4 py-2 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider hover:bg-[#3E2418] cursor-pointer disabled:opacity-50"
                >
                  {pinLoading ? 'Checking' : 'Check'}
                </button>
              </form>
              {pinError && <p className="text-xs text-red-700">{pinError}</p>}
              {pinResult && (
                <div className="text-xs text-[#3E2418] pt-1 space-y-1">
                  <p className="font-medium text-[#2A1810]">
                    {pinResult.serviceable
                      ? `Estimated delivery: ${pinResult.etaDays}`
                      : 'Delivery unavailable for this PIN code.'}
                  </p>
                  <p className="text-[#6E5A4F]">
                    {pinResult.zone} ·{' '}
                    {pinResult.codAvailable ? 'Cash on Delivery eligible' : 'Prepaid only'}
                  </p>
                </div>
              )}
            </div>

            {/* Verified Specifications Table */}
            <div className="border-t border-[#E8DDD0] pt-6">
              <h2 className="font-serif text-2xl text-[#2A1810] mb-4">Weave & Product Details</h2>
              <dl className="divide-y divide-[#E8DDD0] text-sm">
                {specs.map(([label, val]) => (
                  <div key={label} className="py-2.5 grid grid-cols-12 gap-4">
                    <dt className="col-span-5 sm:col-span-4 text-[#6E5A4F]">{label}</dt>
                    <dd className="col-span-7 sm:col-span-8 text-[#2A1810]">{val || '—'}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-xs text-[#6E5A4F] mt-3">
                Note: We only list verified weave, fabric, and loom batch details provided by our manufacturing team.
              </p>
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <section className="mt-20 pt-14 border-t border-[#E8DDD0]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-6">
              <h2 className="font-serif text-3xl text-[#2A1810]">
                Customer Reviews ({productReviews.length})
              </h2>
              {productReviews.length === 0 ? (
                <p className="text-sm text-[#6E5A4F] border border-[#E8DDD0] bg-white p-6">
                  No reviews yet for this saree. Be the first signed-in shopper to share your feedback.
                </p>
              ) : (
                <div className="space-y-4">
                  {productReviews.map((rev) => (
                    <article key={rev.id} className="bg-white border border-[#E8DDD0] p-5">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-0.5 text-[#B88A44]">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-[#B88A44]' : 'text-[#D6C6B2]'}`}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-[#6E5A4F]">{formatDate(rev.createdAt)}</span>
                      </div>
                      <h3 className="font-serif text-xl text-[#2A1810] mb-1">{rev.title}</h3>
                      <p className="text-sm text-[#3E2418] mb-2">{rev.comment}</p>
                      <p className="text-xs text-[#6E5A4F]">— {rev.customerName}</p>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="bg-white border border-[#E8DDD0] p-6">
                <h3 className="font-serif text-2xl text-[#2A1810] mb-2">Write a Review</h3>
                {!user ? (
                  <div className="space-y-4">
                    <p className="text-sm text-[#6E5A4F]">
                      Sign in with Google to leave an authentic review for this saree.
                    </p>
                    <button
                      onClick={() => void signInWithGoogle()}
                      className="px-5 py-2.5 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer"
                    >
                      Sign In With Google
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitReview} className="space-y-4">
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1.5">
                        Rating
                      </label>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            className="p-1 cursor-pointer"
                            aria-label={`${star} stars`}
                          >
                            <Star
                              className={`w-5 h-5 ${star <= rating ? 'fill-[#B88A44] text-[#B88A44]' : 'text-[#D6C6B2]'}`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                        Title
                      </label>
                      <input
                        type="text"
                        required
                        value={revTitle}
                        onChange={(e) => setRevTitle(e.target.value)}
                        placeholder="Summarize your impression"
                        className="w-full border border-[#E8DDD0] px-3 py-2 text-sm focus:outline-none focus:border-[#B88A44]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                        Your Review
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={revComment}
                        onChange={(e) => setRevComment(e.target.value)}
                        placeholder="Share notes on drape, colour, border weaving, or delivery..."
                        className="w-full border border-[#E8DDD0] px-3 py-2 text-sm focus:outline-none focus:border-[#B88A44]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={revSubmitting}
                      className="w-full py-2.5 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider hover:bg-[#3E2418] disabled:opacity-50 cursor-pointer"
                    >
                      {revSubmitting ? 'Publishing...' : 'Submit Review'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 pt-14 border-t border-[#E8DDD0]">
            <h2 className="font-serif text-3xl text-[#2A1810] mb-8">Related Handloom Drapes</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
