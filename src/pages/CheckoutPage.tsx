import React, { useState } from 'react';
import { addDoc, collection, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { CheckCircle2, Lock, Tag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { db, formatINR, handleFirestoreError, OperationType } from '../lib/firebase';
import { Coupon, PaymentMethod, SavedAddress } from '../types/store';

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  handler: (response: RazorpayResponse) => void;
  modal: { ondismiss: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    clearCart,
    settings,
    user,
    userProfile,
    signInWithGoogle,
    navigate,
    showToast,
  } = useStore();

  const [fullName, setFullName] = useState(userProfile?.displayName || user?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Telangana');
  const [pincode, setPincode] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<{
    orderNumber: string;
    total: number;
    paymentMethod: PaymentMethod;
    paymentReference: string;
    modeNotice?: string;
  } | null>(null);

  const shippingFee = cartSubtotal >= settings.freeShippingThreshold ? 0 : settings.standardShippingFee;
  const discountAmount = appliedCoupon
    ? appliedCoupon.discountType === 'percent'
      ? Math.min(
          appliedCoupon.maxDiscount,
          Math.round((cartSubtotal * appliedCoupon.discountValue) / 100)
        )
      : Math.min(cartSubtotal, appliedCoupon.discountValue)
    : 0;
  const totalAmount = Math.max(1, cartSubtotal - discountAmount + shippingFee);

  const applySavedAddress = (addr: SavedAddress) => {
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setLine2(addr.line2);
    setCity(addr.city);
    setStateName(addr.state);
    setPincode(addr.pincode);
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    setAppliedCoupon(null);
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    if (!user) {
      setCouponError('Please sign in first to apply a coupon.');
      return;
    }
    setCheckingCoupon(true);
    try {
      const snap = await getDoc(doc(db, 'coupons', code));
      if (!snap.exists()) {
        setCouponError('Coupon code not found.');
        return;
      }
      const c = { id: snap.id, ...(snap.data() as Omit<Coupon, 'id'>) };
      if (!c.active) {
        setCouponError('This coupon is currently inactive.');
        return;
      }
      if (cartSubtotal < c.minOrderAmount) {
        setCouponError(`Minimum order amount is ${formatINR(c.minOrderAmount)}.`);
        return;
      }
      setAppliedCoupon(c);
      showToast(`Coupon ${c.code} applied`, 'success');
    } catch {
      setCouponError('Unable to verify coupon right now.');
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) {
      showToast('Please sign in with Google to place your order.', 'info');
      return;
    }
    if (cart.length === 0) {
      showToast('Your shopping bag is empty.', 'error');
      return;
    }
    if (!/^[1-9][0-9]{5}$/.test(pincode.trim())) {
      showToast('Please enter a valid 6-digit Indian PIN code.', 'error');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      showToast('Please enter a valid 10-digit mobile number.', 'error');
      return;
    }

    setPlacingOrder(true);
    const orderNumber = `USH-${Date.now().toString().slice(-6)}`;
    let paymentReference = `COD-${orderNumber}`;
    let modeNotice: string | undefined;

    try {
      // Step 1: Server-side payment initialization & signature verification
      const initRes = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountInRupees: totalAmount,
          orderNumber,
          paymentMethod,
        }),
      });
      const initData = await initRes.json();
      if (!initRes.ok) {
        throw new Error(initData.error || 'Payment initialization failed');
      }

      if (initData.mode === 'preview') {
        const verifyRes = await fetch('/api/payments/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: initData.orderId,
            paymentId: initData.previewPaymentId,
            signature: initData.previewSignature,
            mode: 'preview',
          }),
        });
        const verifyData = await verifyRes.json();
        if (!verifyRes.ok || !verifyData.verified) {
          throw new Error('Payment signature verification failed');
        }
        paymentReference = verifyData.reference;
        modeNotice = initData.notice;
      } else if (initData.mode === 'razorpay') {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          throw new Error('Unable to load Razorpay Checkout. Please check your connection.');
        }

        const rzpResult = await new Promise<RazorpayResponse>((resolve, reject) => {
          const rzp = new window.Razorpay!({
            key: initData.keyId,
            amount: initData.amountPaise,
            currency: initData.currency || 'INR',
            name: 'Ushodaya Handlooms',
            description: `Order ${orderNumber}`,
            order_id: initData.orderId,
            prefill: {
              name: fullName.trim(),
              email: user.email || '',
              contact: phone.trim(),
            },
            theme: { color: '#2A1810' },
            handler: (response) => resolve(response),
            modal: {
              ondismiss: () => reject(new Error('Payment cancelled before completion.')),
            },
          });
          rzp.open();
        });

        const verifyRes = await fetch('/api/payments/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: rzpResult.razorpay_order_id,
            paymentId: rzpResult.razorpay_payment_id,
            signature: rzpResult.razorpay_signature,
            mode: 'razorpay',
          }),
        });
        const verifyData = await verifyRes.json();
        if (!verifyRes.ok || !verifyData.verified) {
          throw new Error('Razorpay payment signature verification failed.');
        }
        paymentReference = verifyData.reference;
        modeNotice = 'Payment signature verified via Razorpay. Our team will confirm dispatch shortly.';
      }

      // Step 2: Persist order in Firestore with Pending status & paymentStatus (admin verifies settlement)
      const shippingAddress: SavedAddress = {
        id: `addr-${Date.now()}`,
        fullName: fullName.trim().slice(0, 120),
        phone: phone.trim().slice(0, 20),
        line1: line1.trim().slice(0, 160),
        line2: line2.trim().slice(0, 160),
        city: city.trim().slice(0, 80),
        state: stateName.trim().slice(0, 80),
        pincode: pincode.trim().slice(0, 10),
        label: 'Delivery',
      };

      const orderItems = cart.map(({ product, quantity }) => ({
        productId: product.id,
        name: product.name.slice(0, 140),
        sku: product.sku.slice(0, 60),
        imageUrl: product.images?.[0] || '',
        unitPrice: product.offerPrice > 0 ? product.offerPrice : product.sellingPrice,
        quantity,
        colour: product.colour.slice(0, 60),
      }));

      await addDoc(collection(db, 'orders'), {
        orderNumber,
        userId: user.uid,
        customerName: shippingAddress.fullName,
        customerEmail: user.email || '',
        customerPhone: shippingAddress.phone,
        shippingAddress,
        items: orderItems,
        subtotal: cartSubtotal,
        discountAmount,
        shippingFee,
        totalAmount,
        couponCode: appliedCoupon?.code || '',
        paymentMethod,
        paymentStatus: 'Pending',
        paymentReference: paymentReference.slice(0, 120),
        status: 'Pending',
        trackingNumber: '',
        courierName: '',
        cancellationReason: '',
        adminNotes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      clearCart();
      setPlacedOrder({
        orderNumber,
        total: totalAmount,
        paymentMethod,
        paymentReference,
        modeNotice,
      });
      showToast(`Order ${orderNumber} placed successfully`, 'success');
    } catch (error) {
      if (error instanceof Error && error.message.includes('Missing or insufficient permissions')) {
        handleFirestoreError(error, OperationType.CREATE, 'orders');
      } else {
        showToast(error instanceof Error ? error.message : 'Could not place order.', 'error');
      }
    } finally {
      setPlacingOrder(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="bg-[#FAF6F0] min-h-[70vh] py-16 px-4">
        <div className="max-w-xl mx-auto bg-white border border-[#E8DDD0] p-8 sm:p-10 text-center">
          <CheckCircle2 className="w-12 h-12 text-[#8E6526] mx-auto mb-4" strokeWidth={1.4} />
          <p className="text-xs uppercase tracking-[0.16em] text-[#8E6526] mb-2">
            Order Received
          </p>
          <h1 className="font-serif text-4xl text-[#2A1810] mb-3">
            Thank You For Your Order
          </h1>
          <p className="text-sm text-[#6E5A4F] mb-6">
            Order <span className="font-mono font-medium text-[#2A1810]">{placedOrder.orderNumber}</span> has been recorded for confirmation by our weaving team.
          </p>
          <dl className="bg-[#FAF6F0] border border-[#E8DDD0] p-5 text-sm space-y-2 text-left mb-6 tabular-nums">
            <div className="flex justify-between">
              <dt className="text-[#6E5A4F]">Order Total</dt>
              <dd className="font-semibold text-[#2A1810]">{formatINR(placedOrder.total)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6E5A4F]">Payment Method</dt>
              <dd className="text-[#2A1810]">{placedOrder.paymentMethod}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6E5A4F]">Payment Status</dt>
              <dd className="text-[#8E6526]">Pending Verification</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6E5A4F]">Reference</dt>
              <dd className="font-mono text-xs text-[#2A1810]">{placedOrder.paymentReference}</dd>
            </div>
          </dl>
          {placedOrder.modeNotice && (
            <p className="text-xs text-[#6E5A4F] mb-6">{placedOrder.modeNotice}</p>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => navigate('/account')}
              className="px-6 py-3 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer"
            >
              Track In My Orders
            </button>
            <button
              onClick={() => navigate('/shop')}
              className="px-6 py-3 border border-[#2A1810] text-[#2A1810] text-xs uppercase tracking-wider cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF6F0] min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <p className="text-xs uppercase tracking-[0.16em] text-[#8E6526] mb-1">Secure Checkout</p>
          <h1 className="font-serif text-4xl text-[#2A1810]">Complete Your Order</h1>
        </div>

        {!user ? (
          <div className="max-w-lg bg-white border border-[#E8DDD0] p-8 space-y-4">
            <h2 className="font-serif text-2xl text-[#2A1810]">Sign In To Continue</h2>
            <p className="text-sm text-[#6E5A4F] leading-relaxed">
              Sign in securely with Google so your order receipt, tracking updates, and saved delivery addresses remain protected under your account.
            </p>
            <button
              onClick={() => void signInWithGoogle()}
              className="px-6 py-3 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer"
            >
              Sign In With Google
            </button>
          </div>
        ) : cart.length === 0 ? (
          <div className="max-w-lg bg-white border border-[#E8DDD0] p-8 space-y-4">
            <h2 className="font-serif text-2xl text-[#2A1810]">Your bag is empty</h2>
            <button
              onClick={() => navigate('/shop')}
              className="px-6 py-3 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer"
            >
              Browse Sarees
            </button>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Left Form */}
            <div className="lg:col-span-7 space-y-8">
              {/* Saved Addresses */}
              {userProfile && userProfile.addresses.length > 0 && (
                <div className="bg-white border border-[#E8DDD0] p-6">
                  <h2 className="font-serif text-2xl text-[#2A1810] mb-4">Saved Addresses</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {userProfile.addresses.map((addr) => (
                      <button
                        type="button"
                        key={addr.id}
                        onClick={() => applySavedAddress(addr)}
                        className="text-left border border-[#E8DDD0] hover:border-[#B88A44] p-4 text-xs space-y-1 cursor-pointer"
                      >
                        <div className="font-semibold text-[#2A1810]">
                          {addr.label} · {addr.fullName}
                        </div>
                        <div className="text-[#6E5A4F]">
                          {addr.line1}, {addr.city}, {addr.state} - {addr.pincode}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Shipping Address */}
              <div className="bg-white border border-[#E8DDD0] p-6 space-y-4">
                <h2 className="font-serif text-2xl text-[#2A1810]">Shipping Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                      Full Name *
                    </label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm focus:outline-none focus:border-[#B88A44]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                      Mobile Number *
                    </label>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98480 00000"
                      className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#B88A44]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                    Address Line 1 *
                  </label>
                  <input
                    required
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="House / Flat number, Street"
                    className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm focus:outline-none focus:border-[#B88A44]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                    Landmark / Locality
                  </label>
                  <input
                    value={line2}
                    onChange={(e) => setLine2(e.target.value)}
                    className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm focus:outline-none focus:border-[#B88A44]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                      City *
                    </label>
                    <input
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm focus:outline-none focus:border-[#B88A44]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                      State *
                    </label>
                    <input
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm focus:outline-none focus:border-[#B88A44]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                      PIN Code *
                    </label>
                    <input
                      required
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                      className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#B88A44]"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-white border border-[#E8DDD0] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl text-[#2A1810]">Payment Method</h2>
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#6E5A4F]">
                    <Lock className="w-3.5 h-3.5 text-[#8E6526]" />
                    Server-verified
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      ['UPI', 'UPI (GPay / PhonePe / Paytm)'],
                      ['Razorpay', 'Razorpay Checkout'],
                      ['Card', 'Credit / Debit Card'],
                      ['NetBanking', 'Net Banking'],
                      ['COD', 'Cash on Delivery (COD)'],
                    ] as [PaymentMethod, string][]
                  ).map(([value, label]) => (
                    <label
                      key={value}
                      className={`border p-3.5 flex items-center gap-3 text-sm cursor-pointer transition-colors ${
                        paymentMethod === value
                          ? 'border-[#2A1810] bg-[#FAF6F0]'
                          : 'border-[#E8DDD0] hover:border-[#B88A44]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === value}
                        onChange={() => setPaymentMethod(value)}
                        className="accent-[#2A1810]"
                      />
                      <span className="text-[#2A1810]">{label}</span>
                    </label>
                  ))}
                </div>
                <p className="text-xs text-[#6E5A4F]">
                  Orders remain marked Pending Verification until settled or confirmed by our dispatch team.
                </p>
              </div>
            </div>

            {/* Right Summary */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white border border-[#E8DDD0] p-6 space-y-5 lg:sticky lg:top-28">
                <h2 className="font-serif text-2xl text-[#2A1810] border-b border-[#E8DDD0] pb-3">
                  Order Summary ({cart.length})
                </h2>

                <ul className="divide-y divide-[#F3ECE1] max-h-60 overflow-y-auto pr-1">
                  {cart.map(({ product, quantity }) => {
                    const price = product.offerPrice > 0 ? product.offerPrice : product.sellingPrice;
                    return (
                      <li key={product.id} className="py-2.5 flex justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <p className="text-[#2A1810] truncate">{product.name}</p>
                          <p className="text-xs text-[#6E5A4F]">Qty: {quantity}</p>
                        </div>
                        <span className="tabular-nums text-[#2A1810] shrink-0">
                          {formatINR(price * quantity)}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                {/* Coupon */}
                <div className="pt-3 border-t border-[#E8DDD0]">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-[#6E5A4F] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Coupon code (e.g. WELCOME10)"
                        className="w-full border border-[#E8DDD0] pl-8 pr-3 py-2 text-xs font-mono uppercase focus:outline-none focus:border-[#B88A44]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={(e) => void handleApplyCoupon(e)}
                      disabled={checkingCoupon}
                      className="px-4 py-2 border border-[#2A1810] text-xs uppercase tracking-wider text-[#2A1810] hover:bg-[#F3ECE1] cursor-pointer"
                    >
                      {checkingCoupon ? '...' : 'Apply'}
                    </button>
                  </div>
                  {couponError && <p className="text-xs text-red-700 mt-1.5">{couponError}</p>}
                  {appliedCoupon && (
                    <p className="text-xs text-[#2E5A38] mt-1.5">
                      Applied {appliedCoupon.code}: −{formatINR(discountAmount)}
                    </p>
                  )}
                </div>

                <dl className="space-y-2 text-sm tabular-nums border-t border-[#E8DDD0] pt-4">
                  <div className="flex justify-between">
                    <dt className="text-[#6E5A4F]">Subtotal</dt>
                    <dd>{formatINR(cartSubtotal)}</dd>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-[#2E5A38]">
                      <dt>Discount</dt>
                      <dd>−{formatINR(discountAmount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-[#6E5A4F]">Shipping</dt>
                    <dd>{shippingFee === 0 ? 'Free' : formatINR(shippingFee)}</dd>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-[#E8DDD0] font-semibold text-base text-[#2A1810]">
                    <dt>Total Payable</dt>
                    <dd>{formatINR(totalAmount)}</dd>
                  </div>
                </dl>

                <button
                  type="submit"
                  disabled={placingOrder}
                  className="w-full py-3.5 bg-[#2A1810] hover:bg-[#3E2418] text-[#FAF6F0] text-xs font-medium uppercase tracking-[0.14em] disabled:opacity-50 cursor-pointer"
                >
                  {placingOrder ? 'Verifying & Placing Order...' : `Place Order · ${formatINR(totalAmount)}`}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
