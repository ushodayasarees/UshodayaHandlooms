import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/firebase';
import { SmartImg } from './SmartImg';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    settings,
    navigate,
  } = useStore();

  if (!cartOpen) return null;

  const remainingForFree = Math.max(0, settings.freeShippingThreshold - cartSubtotal);
  const progressPct = Math.min(100, (cartSubtotal / Math.max(1, settings.freeShippingThreshold)) * 100);

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print">
      <div
        className="fixed inset-0 bg-[#2A1810]/55 transition-opacity"
        onClick={() => setCartOpen(false)}
      />
      <aside className="relative w-full max-w-md bg-[#FAF6F0] h-full flex flex-col shadow-2xl border-l border-[#E8DDD0]">
        <div className="px-6 py-4 border-b border-[#E8DDD0] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#8E6526]" strokeWidth={1.6} />
            <h2 className="font-serif text-2xl text-[#2A1810]">Shopping Bag</h2>
          </div>
          <button
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 text-[#6E5A4F] hover:text-[#2A1810] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#F3ECE1] border-b border-[#E8DDD0]">
            <p className="text-xs text-[#3E2418] mb-2">
              {remainingForFree === 0
                ? 'Your order qualifies for complimentary insured shipping.'
                : `Add ${formatINR(remainingForFree)} more for complimentary shipping.`}
            </p>
            <div className="h-1 bg-[#E8DDD0] w-full overflow-hidden">
              <div
                className="h-full bg-[#B88A44] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Line Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#C7B6A2] mb-4" strokeWidth={1.2} />
              <p className="font-serif text-2xl text-[#2A1810] mb-2">Your bag is empty</p>
              <p className="text-sm text-[#6E5A4F] mb-6 max-w-xs">
                Explore authentic Gadwal Pattu and traditional silk weaves directly from our looms.
              </p>
              <button
                onClick={() => {
                  setCartOpen(false);
                  navigate('/shop');
                }}
                className="px-6 py-3 bg-[#2A1810] text-[#FAF6F0] text-xs font-medium uppercase tracking-wider hover:bg-[#3E2418] cursor-pointer"
              >
                Explore Sarees
              </button>
            </div>
          ) : (
            cart.map(({ product, quantity }) => {
              const unitPrice = product.offerPrice > 0 ? product.offerPrice : product.sellingPrice;
              return (
                <div
                  key={product.id}
                  className="flex gap-4 pb-4 border-b border-[#E8DDD0]"
                >
                  <button
                    onClick={() => {
                      setCartOpen(false);
                      navigate(`/product/${product.slug}`);
                    }}
                    className="w-20 h-26 shrink-0 bg-[#F3ECE1] overflow-hidden cursor-pointer"
                  >
                    <SmartImg
                      src={product.images?.[0]}
                      alt={product.name}
                      fallbackLabel={product.name}
                    />
                  </button>
                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        onClick={() => {
                          setCartOpen(false);
                          navigate(`/product/${product.slug}`);
                        }}
                        className="text-left font-serif text-lg leading-tight text-[#2A1810] hover:text-[#8E6526] line-clamp-2 cursor-pointer"
                      >
                        {product.name}
                      </button>
                      <button
                        onClick={() => removeFromCart(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="p-1 text-[#6E5A4F] hover:text-red-700 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-xs text-[#6E5A4F] mt-1">
                      {product.colour} · <span className="font-mono">{product.sku}</span>
                    </div>
                    <div className="mt-auto pt-3 flex items-center justify-between">
                      <div className="flex items-center border border-[#E8DDD0] bg-white">
                        <button
                          onClick={() => updateCartQty(product.id, quantity - 1)}
                          aria-label="Decrease quantity"
                          className="w-7 h-7 flex items-center justify-center text-[#2A1810] hover:bg-[#F3ECE1] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-medium tabular-nums">
                          {quantity}
                        </span>
                        <button
                          onClick={() => updateCartQty(product.id, quantity + 1)}
                          aria-label="Increase quantity"
                          className="w-7 h-7 flex items-center justify-center text-[#2A1810] hover:bg-[#F3ECE1] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-[#2A1810] tabular-nums">
                        {formatINR(unitPrice * quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Totals */}
        {cart.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E8DDD0] space-y-4">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-[#6E5A4F]">Subtotal</span>
              <span className="font-serif text-2xl font-semibold text-[#2A1810] tabular-nums">
                {formatINR(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-[#6E5A4F]">
              Shipping, coupon savings, and payment options calculated at checkout.
            </p>
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => {
                  setCartOpen(false);
                  navigate('/checkout');
                }}
                className="w-full py-3.5 bg-[#2A1810] hover:bg-[#3E2418] text-[#FAF6F0] text-xs font-medium uppercase tracking-wider transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
              <button
                onClick={() => {
                  setCartOpen(false);
                  navigate('/cart');
                }}
                className="w-full py-2.5 border border-[#2A1810] text-[#2A1810] hover:bg-[#F3ECE1] text-xs font-medium uppercase tracking-wider transition-colors cursor-pointer"
              >
                View Full Bag
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
