import React from 'react';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { Product } from '../types/store';
import { formatINR } from '../lib/firebase';
import { useStore } from '../context/StoreContext';
import { SmartImg } from './SmartImg';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { navigate, addToCart, wishlistIds, toggleWishlist, setQuickViewProduct } = useStore();
  const isWishlisted = wishlistIds.includes(product.id);
  const activePrice = product.offerPrice > 0 ? product.offerPrice : product.sellingPrice;
  const hasDiscount = product.offerPrice > 0 && product.offerPrice < product.sellingPrice;

  return (
    <article className="group flex flex-col bg-white border border-[#E8DDD0] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[3/4] bg-[#F3ECE1] overflow-hidden">
        <button
          onClick={() => navigate(`/product/${product.slug}`)}
          className="block w-full h-full cursor-pointer text-left"
          aria-label={`View ${product.name}`}
        >
          <SmartImg
            src={product.images?.[0]}
            alt={product.name}
            fallbackLabel={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </button>

        {/* Quiet unboxed status tag in top-left (max 1 tag per card) */}
        {product.stockQuantity === 0 ? (
          <span className="absolute top-3 left-3 bg-[#2A1810]/90 text-[#FAF6F0] text-[11px] font-medium tracking-wider uppercase px-2.5 py-1">
            Sold Out
          </span>
        ) : hasDiscount && product.discountPercent > 0 ? (
          <span className="absolute top-3 left-3 bg-[#2A1810]/90 text-[#DFC394] text-[11px] font-medium tracking-wider uppercase px-2.5 py-1 tabular-nums">
            {product.discountPercent}% Off
          </span>
        ) : null}

        {/* Minimal icon controls on hover */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              void toggleWishlist(product.id);
            }}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className="w-9 h-9 bg-[#FAF6F0]/95 hover:bg-white border border-[#E8DDD0] flex items-center justify-center text-[#2A1810] transition-colors cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 ${isWishlisted ? 'fill-[#8E6526] text-[#8E6526]' : ''}`}
              strokeWidth={1.6}
            />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setQuickViewProduct(product);
            }}
            aria-label="Quick view"
            className="w-9 h-9 bg-[#FAF6F0]/95 hover:bg-white border border-[#E8DDD0] flex items-center justify-center text-[#2A1810] transition-colors cursor-pointer opacity-100 md:opacity-0 md:group-hover:opacity-100"
          >
            <Eye className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Slide-up add-to-bag bar */}
        <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[#2A1810]/70 via-[#2A1810]/30 to-transparent md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
          <button
            onClick={(e) => {
              e.stopPropagation();
              addToCart(product, 1, true);
            }}
            disabled={product.stockQuantity === 0}
            className="w-full py-2.5 bg-[#FAF6F0] hover:bg-white text-[#2A1810] text-xs font-medium tracking-wider uppercase flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.6} />
            {product.stockQuantity === 0 ? 'Out of Stock' : 'Add to Bag'}
          </button>
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="text-[11px] uppercase tracking-[0.1em] text-[#6E5A4F] mb-1 truncate">
          {product.categoryName} <span aria-hidden="true">·</span>{' '}
          <span className="font-mono">{product.sku}</span>
        </div>

        <button
          onClick={() => navigate(`/product/${product.slug}`)}
          className="text-left font-serif text-lg leading-snug text-[#2A1810] hover:text-[#8E6526] transition-colors mb-2 line-clamp-2 cursor-pointer"
        >
          {product.name}
        </button>

        <div className="mt-auto pt-2 border-t border-[#F3ECE1] flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-base font-semibold text-[#2A1810]">
              {formatINR(activePrice)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-[#6E5A4F] line-through">
                {formatINR(product.sellingPrice)}
              </span>
            )}
          </div>
          <span className="text-xs text-[#6E5A4F] whitespace-nowrap">{product.colour}</span>
        </div>
      </div>
    </article>
  );
};
