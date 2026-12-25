import React, { useCallback, useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { LogOut, MapPin, Package, ShieldCheck, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  db,
  formatDate,
  formatINR,
  handleFirestoreError,
  OperationType,
  toMillis,
} from '../lib/firebase';
import { Order, SavedAddress } from '../types/store';

export const AccountPage: React.FC = () => {
  const {
    user,
    userProfile,
    authReady,
    isAdmin,
    signInWithGoogle,
    signOutUser,
    refreshUserProfile,
    navigate,
    showToast,
  } = useStore();

  const [tab, setTab] = useState<'orders' | 'addresses' | 'profile'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newAddr, setNewAddr] = useState<Omit<SavedAddress, 'id'>>({
    label: 'Home',
    fullName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: 'Telangana',
    pincode: '',
  });

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setPhone(userProfile.phone || '');
    }
  }, [userProfile]);

  const loadMyOrders = useCallback(async () => {
    if (!user) return;
    setLoadingOrders(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'orders'), where('userId', '==', user.uid), limit(50))
      );
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      setOrders(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    } finally {
      setLoadingOrders(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) {
      void loadMyOrders();
    }
  }, [authReady, user, loadMyOrders]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: displayName.trim().slice(0, 120),
        phone: phone.trim().slice(0, 20),
        updatedAt: serverTimestamp(),
      });
      await refreshUserProfile();
      showToast('Profile updated', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userProfile) return;
    if (userProfile.addresses.length >= 5) {
      showToast('Maximum 5 saved addresses allowed.', 'error');
      return;
    }
    const created: SavedAddress = { ...newAddr, id: `addr-${Date.now()}` };
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        addresses: [...userProfile.addresses, created],
        updatedAt: serverTimestamp(),
      });
      setNewAddr({
        label: 'Home',
        fullName: '',
        phone: '',
        line1: '',
        line2: '',
        city: '',
        state: 'Telangana',
        pincode: '',
      });
      await refreshUserProfile();
      showToast('Address saved', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleDeleteAddress = async (addrId: string) => {
    if (!user || !userProfile) return;
    const next = userProfile.addresses.filter((a) => a.id !== addrId);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        addresses: next,
        updatedAt: serverTimestamp(),
      });
      await refreshUserProfile();
      showToast('Address removed', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleCancelOrder = async (order: Order) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: 'Cancelled',
        cancellationReason: 'Cancelled by customer',
        updatedAt: serverTimestamp(),
      });
      showToast(`Order ${order.orderNumber} cancelled`, 'info');
      await loadMyOrders();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  if (!authReady) {
    return <div className="p-16 text-center text-sm text-[#6E5A4F]">Loading account...</div>;
  }

  if (!user) {
    return (
      <div className="bg-[#FAF6F0] min-h-[70vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E8DDD0] p-8 sm:p-10 text-center">
          <p className="text-xs uppercase tracking-[0.16em] text-[#8E6526] mb-2">
            Customer Account
          </p>
          <h1 className="font-serif text-4xl text-[#2A1810] mb-3">Welcome Back</h1>
          <p className="text-sm text-[#6E5A4F] leading-relaxed mb-7">
            Sign in with your Google account to view your orders, track deliveries, manage saved addresses, and sync your wishlist across devices.
          </p>
          <button
            onClick={() => void signInWithGoogle()}
            className="w-full py-3.5 bg-[#2A1810] hover:bg-[#3E2418] text-[#FAF6F0] text-xs font-medium uppercase tracking-[0.14em] cursor-pointer"
          >
            Continue With Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF6F0] min-h-[70vh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8DDD0] mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#8E6526] mb-1">My Account</p>
            <h1 className="font-serif text-4xl text-[#2A1810]">
              {userProfile?.displayName || user.displayName || 'Customer'}
            </h1>
            <p className="text-sm text-[#6E5A4F]">{user.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <button
                onClick={() => navigate('/admin')}
                className="px-4 py-2 bg-[#B88A44] text-[#2A1810] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" /> Admin Dashboard
              </button>
            )}
            <button
              onClick={() => void signOutUser()}
              className="px-4 py-2 border border-[#E8DDD0] bg-white text-xs uppercase tracking-wider text-[#2A1810] inline-flex items-center gap-2 hover:bg-[#F3ECE1] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F3ECE1] border border-[#E8DDD0] inline-flex mb-8">
          {[
            { id: 'orders', label: 'My Orders' },
            { id: 'addresses', label: 'Saved Addresses' },
            { id: 'profile', label: 'Profile' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-4 py-2 text-xs font-medium cursor-pointer ${
                tab === t.id ? 'bg-[#2A1810] text-[#FAF6F0]' : 'text-[#3E2418]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'orders' && (
          <div className="space-y-4">
            {loadingOrders ? (
              <p className="text-sm text-[#6E5A4F]">Loading your orders...</p>
            ) : orders.length === 0 ? (
              <div className="bg-white border border-[#E8DDD0] p-10 text-center">
                <Package className="w-8 h-8 text-[#C7B6A2] mx-auto mb-3" />
                <p className="font-serif text-2xl text-[#2A1810] mb-2">No orders yet</p>
                <p className="text-sm text-[#6E5A4F] mb-5">
                  When you place an order, its status and tracking number will appear here.
                </p>
                <button
                  onClick={() => navigate('/shop')}
                  className="px-6 py-2.5 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer"
                >
                  Shop Sarees
                </button>
              </div>
            ) : (
              orders.map((order) => (
                <article key={order.id} className="bg-white border border-[#E8DDD0] p-6 space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#F3ECE1] pb-3">
                    <div>
                      <span className="font-mono text-sm font-semibold text-[#2A1810]">
                        {order.orderNumber}
                      </span>{' '}
                      <span className="text-xs text-[#6E5A4F]">
                        · {formatDate(order.createdAt)} · {order.paymentMethod}
                      </span>
                    </div>
                    <div className="text-xs uppercase tracking-wider font-medium text-[#8E6526]">
                      Status: {order.status} · Payment: {order.paymentStatus}
                    </div>
                  </div>

                  <div className="space-y-2 text-sm">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between gap-4">
                        <span className="text-[#2A1810]">
                          {item.name} × {item.quantity} ({item.colour})
                        </span>
                        <span className="tabular-nums text-[#3E2418]">
                          {formatINR(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-[#F3ECE1] flex flex-wrap items-center justify-between gap-4 text-sm">
                    <div className="text-xs text-[#6E5A4F]">
                      {order.trackingNumber ? (
                        <span>
                          Tracking: <strong className="font-mono text-[#2A1810]">{order.trackingNumber}</strong>
                          {order.courierName ? ` (${order.courierName})` : ''}
                        </span>
                      ) : (
                        <span>Tracking number will appear once dispatched.</span>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-semibold text-[#2A1810] tabular-nums">
                        Total: {formatINR(order.totalAmount)}
                      </span>
                      {['Pending', 'Confirmed'].includes(order.status) && (
                        <button
                          onClick={() => void handleCancelOrder(order)}
                          className="text-xs text-red-700 hover:underline cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {tab === 'addresses' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-3">
              {userProfile?.addresses.length === 0 && (
                <p className="text-sm text-[#6E5A4F] bg-white border border-[#E8DDD0] p-6">
                  No saved addresses yet.
                </p>
              )}
              {userProfile?.addresses.map((addr) => (
                <div key={addr.id} className="bg-white border border-[#E8DDD0] p-5 flex justify-between gap-3">
                  <div className="text-sm space-y-1">
                    <div className="flex items-center gap-1.5 font-medium text-[#2A1810]">
                      <MapPin className="w-3.5 h-3.5 text-[#8E6526]" />
                      {addr.label} · {addr.fullName}
                    </div>
                    <p className="text-[#6E5A4F]">
                      {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}, {addr.city}, {addr.state} - {addr.pincode}
                    </p>
                    <p className="text-xs text-[#6E5A4F] tabular-nums">{addr.phone}</p>
                  </div>
                  <button
                    onClick={() => void handleDeleteAddress(addr.id)}
                    aria-label="Delete address"
                    className="text-[#6E5A4F] hover:text-red-700 self-start cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddAddress} className="lg:col-span-6 bg-white border border-[#E8DDD0] p-6 space-y-3">
              <h2 className="font-serif text-2xl text-[#2A1810] mb-2">Add New Address</h2>
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Label (Home / Studio)" value={newAddr.label} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} className="border border-[#E8DDD0] px-3 py-2 text-sm" />
                <input required placeholder="Full Name" value={newAddr.fullName} onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })} className="border border-[#E8DDD0] px-3 py-2 text-sm" />
              </div>
              <input required placeholder="Mobile Number" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
              <input required placeholder="Street Address" value={newAddr.line1} onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
              <input placeholder="Landmark (optional)" value={newAddr.line2} onChange={(e) => setNewAddr({ ...newAddr, line2: e.target.value })} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
              <div className="grid grid-cols-3 gap-3">
                <input required placeholder="City" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} className="border border-[#E8DDD0] px-3 py-2 text-sm" />
                <input required placeholder="State" value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} className="border border-[#E8DDD0] px-3 py-2 text-sm" />
                <input required maxLength={6} placeholder="PIN" value={newAddr.pincode} onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value.replace(/\D/g, '') })} className="border border-[#E8DDD0] px-3 py-2 text-sm tabular-nums" />
              </div>
              <button type="submit" className="w-full py-2.5 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer">
                Save Address
              </button>
            </form>
          </div>
        )}

        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="max-w-md bg-white border border-[#E8DDD0] p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#2A1810]">Profile Details</h2>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Full Name</label>
              <input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Email</label>
              <input disabled value={user.email || ''} className="w-full border border-[#E8DDD0] bg-[#F3ECE1] px-3 py-2 text-sm text-[#6E5A4F]" />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Phone Number</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm tabular-nums" />
            </div>
            <button type="submit" disabled={savingProfile} className="px-6 py-2.5 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50">
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
