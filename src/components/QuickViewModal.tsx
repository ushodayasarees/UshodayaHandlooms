import React, { useState } from 'react';
import { Heart, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/firebase';
import { SmartImg } from './SmartImg';

export const QuickViewModal: React.FC = () => {
  const {
    quickViewProduct: product,
    setQuickViewProduct,
    addToCart,
    navigate,
    wishlistIds,
    toggleWishlist,
  } = useStore();
  const [qty, setQty] = useState(1);

  if (!product) return null;

  const activePrice = product.offerPrice > 0 ? product.offerPrice : product.sellingPrice;
  const hasDiscount = product.offerPrice > 0 && product.offerPrice < product.sellingPrice;
  const isWishlisted = wishlistIds.includes(product.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
      <div
        className="fixed inset-0 bg-[#2A1810]/60"
        onClick={() => setQuickViewProduct(null)}
      />
      <div className="relative bg-[#FAF6F0] max-w-3xl w-full max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 border border-[#E8DDD0] shadow-2xl">
        <button
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 w-9 h-9 bg-white border border-[#E8DDD0] flex items-center justify-center text-[#2A1810] hover:bg-[#F3ECE1] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="aspect-[3/4] md:aspect-auto bg-[#F3ECE1]">
          <SmartImg
            src={product.images?.[0]}
            alt={product.name}
            fallbackLabel={product.name}
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col">
          <div className="text-[11px] uppercase tracking-[0.12em] text-[#6E5A4F] mb-2">
            {product.categoryName} · <span className="font-mono">{product.sku}</span>
          </div>
          <h3 className="font-serif text-3xl text-[#2A1810] leading-tight mb-3">
            {product.name}
          </h3>
          <div className="flex items-baseline gap-3 tabular-nums mb-4">
            <span className="text-2xl font-semibold text-[#2A1810]">{formatINR(activePrice)}</span>
            {hasDiscount && (
              <>
                <span className="text-sm text-[#6E5A4F] line-through">
                  {formatINR(product.sellingPrice)}
                </span>
                <span className="text-xs font-medium text-[#8E6526]">
                  Save {product.discountPercent}%
                </span>
              </>
            )}
          </div>
          <p className="text-sm text-[#3E2418] leading-relaxed mb-5 line-clamp-4">
            {product.description}
          </p>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs border-y border-[#E8DDD0] py-4 mb-6">
            <div>
              <dt className="text-[#6E5A4F]">Colour</dt>
              <dd className="text-[#2A1810] font-medium">{product.colour}</dd>
            </div>
            <div>
              <dt className="text-[#6E5A4F]">Weave</dt>
              <dd className="text-[#2A1810] font-medium">{product.sareeType}</dd>
            </div>
            <div>
              <dt className="text-[#6E5A4F]">Length</dt>
              <dd className="text-[#2A1810] font-medium">{product.sareeLength}</dd>
            </div>
            <div>
              <dt className="text-[#6E5A4F]">Availability</dt>
              <dd className="text-[#2A1810] font-medium tabular-nums">
                {product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : 'Sold out'}
              </dd>
            </div>
          </dl>

          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center border border-[#E8DDD0] bg-white">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-10 h-11 text-[#2A1810] hover:bg-[#F3ECE1] cursor-pointer"
              >
                −
              </button>
              <span className="w-10 text-center text-sm tabular-nums">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stockQuantity), q + 1))}
                className="w-10 h-11 text-[#2A1810] hover:bg-[#F3ECE1] cursor-pointer"
              >
                +
              </button>
            </div>

            <button
              onClick={() => {
                addToCart(product, qty, true);
                setQuickViewProduct(null);
              }}
              disabled={product.stockQuantity === 0}
              className="flex-1 h-11 bg-[#2A1810] hover:bg-[#3E2418] text-[#FAF6F0] text-xs font-medium uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              Add to Bag
            </button>

            <button
              onClick={() => void toggleWishlist(product.id)}
              aria-label="Wishlist"
              className="w-11 h-11 border border-[#E8DDD0] bg-white flex items-center justify-center text-[#2A1810] hover:border-[#B88A44] cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#8E6526] text-[#8E6526]' : ''}`} />
            </button>
          </div>

          <button
            onClick={() => {
              const slug = product.slug;
              setQuickViewProduct(null);
              navigate(`/product/${slug}`);
            }}
            className="text-xs uppercase tracking-wider text-[#8E6526] underline underline-offset-4 hover:text-[#2A1810] self-start cursor-pointer"
          >
            View Complete Saree Details
          </button>
        </div>
      </div>
    </div>
  );
};
