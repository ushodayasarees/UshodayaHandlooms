import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/firebase';
import { SmartImg } from '../components/SmartImg';

export const CartPage: React.FC = () => {
  const { cart, cartSubtotal, settings, updateCartQty, removeFromCart, navigate } = useStore();
  const shippingFee = cartSubtotal >= settings.freeShippingThreshold ? 0 : settings.standardShippingFee;
  const total = cartSubtotal + (cart.length > 0 ? shippingFee : 0);

  return (
    <div className="bg-[#FAF6F0] min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="font-serif text-4xl text-[#2A1810] mb-8">Your Shopping Bag</h1>

        {cart.length === 0 ? (
          <div className="bg-white border border-[#E8DDD0] p-14 text-center">
            <ShoppingBag className="w-10 h-10 text-[#C7B6A2] mx-auto mb-4" strokeWidth={1.3} />
            <p className="font-serif text-3xl text-[#2A1810] mb-2">Your bag is currently empty</p>
            <p className="text-sm text-[#6E5A4F] mb-6">
              Browse our latest Gadwal Pattu, traditional silk, and wedding weaves.
            </p>
            <button
              onClick={() => navigate('/shop')}
              className="px-7 py-3 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-8 bg-white border border-[#E8DDD0] divide-y divide-[#E8DDD0]">
              {cart.map(({ product, quantity }) => {
                const unitPrice = product.offerPrice > 0 ? product.offerPrice : product.sellingPrice;
                return (
                  <div key={product.id} className="p-5 flex gap-5">
                    <button
                      onClick={() => navigate(`/product/${product.slug}`)}
                      className="w-24 h-32 bg-[#F3ECE1] shrink-0 overflow-hidden cursor-pointer"
                    >
                      <SmartImg src={product.images?.[0]} alt={product.name} />
                    </button>
                    <div className="flex-1 flex flex-col">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-[11px] uppercase tracking-wider text-[#6E5A4F] mb-1">
                            {product.categoryName} · <span className="font-mono">{product.sku}</span>
                          </div>
                          <button
                            onClick={() => navigate(`/product/${product.slug}`)}
                            className="font-serif text-2xl text-[#2A1810] hover:text-[#8E6526] text-left cursor-pointer"
                          >
                            {product.name}
                          </button>
                          <p className="text-xs text-[#6E5A4F] mt-1">
                            Colour: {product.colour} · {product.sareeLength}
                          </p>
                        </div>
                        <button
                          onClick={() => removeFromCart(product.id)}
                          aria-label="Remove item"
                          className="text-[#6E5A4F] hover:text-red-700 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-auto pt-4 flex items-center justify-between">
                        <div className="flex items-center border border-[#E8DDD0]">
                          <button
                            onClick={() => updateCartQty(product.id, quantity - 1)}
                            className="w-9 h-9 flex items-center justify-center hover:bg-[#F3ECE1] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-10 text-center text-sm tabular-nums">{quantity}</span>
                          <button
                            onClick={() => updateCartQty(product.id, quantity + 1)}
                            className="w-9 h-9 flex items-center justify-center hover:bg-[#F3ECE1] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="text-base font-semibold text-[#2A1810]">
                            {formatINR(unitPrice * quantity)}
                          </div>
                          <div className="text-xs text-[#6E5A4F]">
                            {formatINR(unitPrice)} each
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-4">
              <div className="bg-white border border-[#E8DDD0] p-6 space-y-4 lg:sticky lg:top-28">
                <h2 className="font-serif text-2xl text-[#2A1810] border-b border-[#E8DDD0] pb-3">
                  Order Summary
                </h2>
                <div className="space-y-2 text-sm tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#6E5A4F]">Subtotal</span>
                    <span className="text-[#2A1810]">{formatINR(cartSubtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6E5A4F]">Shipping</span>
                    <span className="text-[#2A1810]">
                      {shippingFee === 0 ? 'Free' : formatINR(shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-[#E8DDD0] font-semibold text-base text-[#2A1810]">
                    <span>Estimated Total</span>
                    <span>{formatINR(total)}</span>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/checkout')}
                  className="w-full py-3.5 bg-[#2A1810] hover:bg-[#3E2418] text-[#FAF6F0] text-xs uppercase tracking-[0.14em] cursor-pointer"
                >
                  Proceed to Checkout
                </button>
                <button
                  onClick={() => navigate('/shop')}
                  className="w-full py-2.5 text-xs uppercase tracking-wider text-[#6E5A4F] hover:text-[#2A1810] cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
