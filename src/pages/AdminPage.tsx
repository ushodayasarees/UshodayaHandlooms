import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  BarChart3,
  Boxes,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PackageCheck,
  PlusSquare,
  Printer,
  Settings,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStore } from '../context/StoreContext';
import {
  db,
  formatDate,
  formatINR,
  handleFirestoreError,
  OperationType,
  PRIMARY_ADMIN_EMAIL,
  slugify,
  toMillis,
} from '../lib/firebase';
import {
  DEFAULT_SETTINGS,
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_PRODUCTS,
} from '../lib/seedData';
import {
  Banner,
  Category,
  Coupon,
  EnquiryStatus,
  InventoryRecord,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  Review,
  StoreSettings,
  UserProfile,
  WholesaleEnquiry,
} from '../types/store';
import { ProductForm } from '../components/admin/ProductForm';
import { SmartImg } from '../components/SmartImg';

type AdminTab =
  | 'overview'
  | 'add-product'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'inventory'
  | 'wholesale'
  | 'coupons'
  | 'banners'
  | 'reviews'
  | 'reports'
  | 'settings'
  | 'profile';

export const AdminPage: React.FC = () => {
  const {
    user,
    authReady,
    isAdmin,
    signInWithGoogle,
    signOutUser,
    navigate,
    refreshCatalogue,
    showToast,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Admin datasets from Firestore
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [inventory, setInventory] = useState<InventoryRecord[]>([]);
  const [enquiries, setEnquiries] = useState<WholesaleEnquiry[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Edit state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [chartPeriod, setChartPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');

  // Category quick create
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // Coupon quick create
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    description: '',
    discountType: 'percent' as 'percent' | 'fixed',
    discountValue: 10,
    minOrderAmount: 3000,
    maxDiscount: 1500,
    expiryDate: '2027-12-31',
  });

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [prodR, catR, ordR, usrR, invR, enqR, cpnR, banR, revR, setR] =
        await Promise.all([
          getDocs(query(collection(db, 'products'), limit(200))),
          getDocs(query(collection(db, 'categories'), limit(100))),
          getDocs(query(collection(db, 'orders'), limit(200))),
          getDocs(query(collection(db, 'users'), limit(200))),
          getDocs(query(collection(db, 'inventory'), limit(200))),
          getDocs(query(collection(db, 'wholesaleEnquiries'), limit(200))),
          getDocs(query(collection(db, 'coupons'), limit(100))),
          getDocs(query(collection(db, 'banners'), limit(50))),
          getDocs(query(collection(db, 'reviews'), limit(200))),
          getDocs(query(collection(db, 'settings'), limit(5))),
        ]);

      setProducts(prodR.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) })));
      setCategories(
        catR.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      );
      setOrders(
        ordR.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
      );
      setCustomers(usrR.docs.map((d) => d.data() as UserProfile));
      setInventory(invR.docs.map((d) => d.data() as InventoryRecord));
      setEnquiries(
        enqR.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<WholesaleEnquiry, 'id'>) }))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
      );
      setCoupons(cpnR.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) })));
      setBanners(
        banR.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Banner, 'id'>) }))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      );
      setReviews(
        revR.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
      );
      const storeDoc = setR.docs.find((d) => d.id === 'store');
      if (storeDoc) {
        setSettingsForm(storeDoc.data() as StoreSettings);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'admin');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAdminData();
    }
  }, [authReady, isAdmin, loadAdminData]);

  // Explicit admin action to publish realistic demo catalogue to Firestore once
  const handleSeedCatalogue = async () => {
    setSeeding(true);
    try {
      for (const cat of SEED_CATEGORIES) {
        await setDoc(doc(db, 'categories', cat.id), {
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          imageUrl: cat.imageUrl,
          featured: cat.featured,
          sortOrder: cat.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const ban of SEED_BANNERS) {
        await setDoc(doc(db, 'banners', ban.id), {
          title: ban.title,
          subtitle: ban.subtitle,
          ctaText: ban.ctaText,
          ctaLink: ban.ctaLink,
          imageUrl: ban.imageUrl,
          placement: ban.placement,
          isActive: ban.isActive,
          sortOrder: ban.sortOrder,
          updatedAt: serverTimestamp(),
        });
      }
      for (const cpn of SEED_COUPONS) {
        await setDoc(doc(db, 'coupons', cpn.code), {
          code: cpn.code,
          description: cpn.description,
          discountType: cpn.discountType,
          discountValue: cpn.discountValue,
          minOrderAmount: cpn.minOrderAmount,
          maxDiscount: cpn.maxDiscount,
          active: cpn.active,
          expiryDate: cpn.expiryDate,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const prod of SEED_PRODUCTS) {
        const { id, purchasePrice, loomBatch, ...publicFields } = prod;
        await setDoc(doc(db, 'products', id), {
          ...publicFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'inventory', id), {
          productId: id,
          sku: prod.sku,
          productName: prod.name,
          purchasePrice,
          stockQuantity: prod.stockQuantity,
          lowStockThreshold: 5,
          loomBatch,
          notes: 'Initial loom stock batch',
          updatedAt: serverTimestamp(),
        });
      }
      await setDoc(doc(db, 'settings', 'store'), {
        ...DEFAULT_SETTINGS,
        updatedAt: serverTimestamp(),
      });
      showToast('Demo catalogue published live to Firestore', 'success');
      await loadAdminData();
      await refreshCatalogue();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seed');
    } finally {
      setSeeding(false);
    }
  };

  // Analytics from actual Firestore orders
  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled' && o.status !== 'Returned');
    const revenue = validOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const pending = orders.filter((o) => o.status === 'Pending' || o.status === 'Confirmed').length;
    const delivered = orders.filter((o) => o.status === 'Delivered').length;
    const cancelled = orders.filter((o) => o.status === 'Cancelled').length;
    const lowStock = products.filter((p) => p.stockQuantity <= 5);
    return { revenue, totalOrders: orders.length, pending, delivered, cancelled, lowStock };
  }, [orders, products]);

  const chartData = useMemo(() => {
    const buckets = new Map<string, number>();
    const fmt = (ms: number) => {
      const d = new Date(ms || Date.now());
      if (chartPeriod === 'daily') return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      if (chartPeriod === 'weekly') {
        const week = Math.ceil(d.getDate() / 7);
        return `${d.toLocaleDateString('en-IN', { month: 'short' })} W${week}`;
      }
      if (chartPeriod === 'yearly') return String(d.getFullYear());
      return d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    };
    orders
      .filter((o) => o.status !== 'Cancelled')
      .forEach((o) => {
        const key = fmt(toMillis(o.createdAt));
        buckets.set(key, (buckets.get(key) || 0) + (o.totalAmount || 0));
      });
    return Array.from(buckets.entries()).map(([label, sales]) => ({ label, sales }));
  }, [orders, chartPeriod]);

  const bestSelling = useMemo(
    () => [...products].sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0)).slice(0, 5),
    [products]
  );

  // Access Gate
  if (!authReady) {
    return <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center text-sm text-[#6E5A4F]">Verifying admin access...</div>;
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#2A1810] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FAF6F0] p-8 sm:p-10 text-center border border-[#B88A44]/40">
          <p className="text-xs uppercase tracking-[0.2em] text-[#8E6526] mb-2">Protected Console</p>
          <h1 className="font-serif text-4xl text-[#2A1810] mb-3">Ushodaya Admin</h1>
          <p className="text-sm text-[#6E5A4F] mb-7">
            Sign in with your authorized administrator Google account ({PRIMARY_ADMIN_EMAIL}) to manage sarees, orders, inventory, and wholesale enquiries.
          </p>
          <button
            onClick={() => void signInWithGoogle()}
            className="w-full py-3.5 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer"
          >
            Sign In As Administrator
          </button>
          <button
            onClick={() => navigate('/')}
            className="mt-4 text-xs text-[#6E5A4F] hover:text-[#2A1810] cursor-pointer"
          >
            ← Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E8DDD0] p-8 text-center">
          <h1 className="font-serif text-3xl text-[#2A1810] mb-2">Access Restricted</h1>
          <p className="text-sm text-[#6E5A4F] mb-6">
            Your account ({user.email}) does not have administrator privileges for this dashboard.
          </p>
          <div className="flex justify-center gap-3">
            <button onClick={() => navigate('/')} className="px-5 py-2.5 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer">
              Back to Store
            </button>
            <button onClick={() => void signOutUser()} className="px-5 py-2.5 border border-[#E8DDD0] text-xs uppercase tracking-wider cursor-pointer">
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navLinks: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Dashboard Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'add-product', label: 'Add New Product', icon: <PlusSquare className="w-4 h-4" /> },
    { id: 'products', label: 'Manage Products', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'categories', label: 'Categories', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders', icon: <PackageCheck className="w-4 h-4" /> },
    { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
    { id: 'inventory', label: 'Inventory', icon: <Boxes className="w-4 h-4" /> },
    { id: 'wholesale', label: 'Wholesale Enquiries', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'coupons', label: 'Coupons', icon: <Tag className="w-4 h-4" /> },
    { id: 'banners', label: 'Homepage Banners', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'reviews', label: 'Customer Reviews', icon: <Star className="w-4 h-4" /> },
    { id: 'reports', label: 'Sales Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'settings', label: 'Website Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'profile', label: 'Admin Profile', icon: <UserCircle className="w-4 h-4" /> },
  ];

  const handleUpdateOrder = async (
    order: Order,
    updates: Partial<Pick<Order, 'status' | 'paymentStatus' | 'trackingNumber' | 'courierName' | 'adminNotes'>>
  ) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), { ...updates, updatedAt: serverTimestamp() });
      showToast(`Order ${order.orderNumber} updated`, 'success');
      await loadAdminData();
      setSelectedOrder((prev) => (prev && prev.id === order.id ? { ...prev, ...updates } : prev));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const handleExportCsv = () => {
    const header = 'Order Number,Date,Customer,Status,Payment Method,Payment Status,Total INR\n';
    const rows = orders
      .map(
        (o) =>
          `${o.orderNumber},"${formatDate(o.createdAt)}","${o.customerName}",${o.status},${o.paymentMethod},${o.paymentStatus},${o.totalAmount}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ushodaya-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredAdminProducts = products.filter((p) => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return true;
    return `${p.name} ${p.sku} ${p.categoryName}`.toLowerCase().includes(q);
  });

  const filteredAdminOrders = orders.filter((o) => {
    if (orderStatusFilter !== 'All' && o.status !== orderStatusFilter) return false;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return `${o.orderNumber} ${o.customerName} ${o.customerEmail}`.toLowerCase().includes(q);
  });

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#2A1810] text-[#E8DDD0] flex flex-col transition-transform lg:static lg:translate-x-0 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 py-5 border-b border-[#3E2418] flex items-center justify-between">
          <div>
            <button onClick={() => navigate('/')} className="font-serif text-xl tracking-[0.12em] text-[#FAF6F0] cursor-pointer">
              USHODAYA
            </button>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#DFC394]">Admin Console</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-[#E8DDD0] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {navLinks.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                if (item.id !== 'add-product') setEditingProduct(null);
                setTab(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs tracking-wide transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-[#B88A44] text-[#2A1810] font-semibold'
                  : 'text-[#E8DDD0]/85 hover:bg-[#3E2418] hover:text-white'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-[#3E2418] space-y-1">
          <button
            onClick={() => navigate('/')}
            className="w-full text-left px-3 py-2 text-xs text-[#DFC394] hover:bg-[#3E2418] cursor-pointer"
          >
            View Live Storefront →
          </button>
          <button
            onClick={() => void signOutUser()}
            className="w-full flex items-center gap-3 px-3 py-2 text-xs text-[#E8DDD0]/80 hover:bg-[#3E2418] cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#E8DDD0] px-4 sm:px-8 h-16 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 -ml-2 text-[#2A1810] cursor-pointer">
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-serif text-2xl text-[#2A1810] truncate">
              {navLinks.find((n) => n.id === tab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#6E5A4F]">
            {loading && <span>Syncing...</span>}
            {products.length === 0 && (
              <button
                onClick={() => void handleSeedCatalogue()}
                disabled={seeding}
                className="px-3.5 py-2 bg-[#B88A44] text-[#2A1810] font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {seeding ? 'Publishing...' : 'Seed Demo Catalogue'}
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {/* 1. OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ['Total Revenue', formatINR(metrics.revenue)],
                  ['Total Orders', String(metrics.totalOrders)],
                  ['Total Products', String(products.length)],
                  ['Total Customers', String(customers.length)],
                  ['Pending Orders', String(metrics.pending)],
                  ['Delivered Orders', String(metrics.delivered)],
                  ['Cancelled Orders', String(metrics.cancelled)],
                  ['Low Stock Products', String(metrics.lowStock.length)],
                ].map(([label, val]) => (
                  <div key={label} className="bg-white border border-[#E8DDD0] p-5">
                    <p className="text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">{label}</p>
                    <p className="font-serif text-3xl text-[#2A1810] tabular-nums">{val}</p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-[#E8DDD0] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                  <h2 className="font-serif text-2xl text-[#2A1810]">Sales Overview</h2>
                  <div className="flex items-center gap-1 p-1 bg-[#F3ECE1]">
                    {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((p) => (
                      <button
                        key={p}
                        onClick={() => setChartPeriod(p)}
                        className={`px-3 py-1 text-xs capitalize cursor-pointer ${
                          chartPeriod === p ? 'bg-[#2A1810] text-[#FAF6F0]' : 'text-[#3E2418]'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                {chartData.length === 0 ? (
                  <p className="text-sm text-[#6E5A4F] py-12 text-center">
                    No live orders recorded yet. Sales charts update automatically from database orders.
                  </p>
                ) : (
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E8DDD0" />
                        <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#6E5A4F' }} />
                        <YAxis tick={{ fontSize: 12, fill: '#6E5A4F' }} />
                        <Tooltip formatter={(val) => formatINR(Number(val))} />
                        <Bar dataKey="sales" fill="#2A1810" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#E8DDD0] p-6">
                  <h3 className="font-serif text-2xl text-[#2A1810] mb-4">Recent Orders</h3>
                  {orders.length === 0 ? (
                    <p className="text-sm text-[#6E5A4F]">No orders yet.</p>
                  ) : (
                    <ul className="divide-y divide-[#F3ECE1] text-sm">
                      {orders.slice(0, 5).map((o) => (
                        <li key={o.id} className="py-2.5 flex justify-between gap-3">
                          <span>
                            <strong className="font-mono text-xs">{o.orderNumber}</strong> · {o.customerName}
                          </span>
                          <span className="tabular-nums text-[#8E6526]">
                            {formatINR(o.totalAmount)} · {o.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-white border border-[#E8DDD0] p-6">
                  <h3 className="font-serif text-2xl text-[#2A1810] mb-4">Low Stock Alerts (≤ 5)</h3>
                  {metrics.lowStock.length === 0 ? (
                    <p className="text-sm text-[#6E5A4F]">All published sarees are adequately stocked.</p>
                  ) : (
                    <ul className="divide-y divide-[#F3ECE1] text-sm">
                      {metrics.lowStock.slice(0, 6).map((p) => (
                        <li key={p.id} className="py-2.5 flex justify-between gap-3">
                          <span className="truncate">{p.name}</span>
                          <span className="tabular-nums text-red-700 font-medium shrink-0">
                            {p.stockQuantity} left
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#E8DDD0] p-6">
                  <h3 className="font-serif text-2xl text-[#2A1810] mb-4">Best Selling Sarees</h3>
                  <ul className="divide-y divide-[#F3ECE1] text-sm">
                    {bestSelling.map((p) => (
                      <li key={p.id} className="py-2.5 flex justify-between gap-3">
                        <span className="truncate">{p.name}</span>
                        <span className="tabular-nums text-[#6E5A4F] shrink-0">{p.soldCount} sold</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white border border-[#E8DDD0] p-6">
                  <h3 className="font-serif text-2xl text-[#2A1810] mb-4">Latest Customers</h3>
                  {customers.length === 0 ? (
                    <p className="text-sm text-[#6E5A4F]">No customer profiles yet.</p>
                  ) : (
                    <ul className="divide-y divide-[#F3ECE1] text-sm">
                      {customers.slice(0, 5).map((c) => (
                        <li key={c.uid} className="py-2.5 flex justify-between gap-3">
                          <span>{c.displayName}</span>
                          <span className="text-xs text-[#6E5A4F] truncate">{c.email}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. ADD / EDIT PRODUCT */}
          {tab === 'add-product' && (
            <ProductForm
              categories={categories.length ? categories : SEED_CATEGORIES}
              editingProduct={editingProduct}
              initialPurchasePrice={
                editingProduct
                  ? inventory.find((i) => i.productId === editingProduct.id)?.purchasePrice || 0
                  : 0
              }
              initialLoomBatch={
                editingProduct
                  ? inventory.find((i) => i.productId === editingProduct.id)?.loomBatch || ''
                  : ''
              }
              onSaved={async () => {
                setEditingProduct(null);
                await loadAdminData();
                await refreshCatalogue();
                setTab('products');
              }}
              onCancel={() => {
                setEditingProduct(null);
                setTab('products');
              }}
              showToast={showToast}
            />
          )}

          {/* 3. MANAGE PRODUCTS */}
          {tab === 'products' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search products by name, SKU, category..."
                  className="bg-white border border-[#E8DDD0] px-3 py-2 text-sm w-full sm:w-80"
                />
                <button
                  onClick={() => {
                    setEditingProduct(null);
                    setTab('add-product');
                  }}
                  className="px-5 py-2.5 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer"
                >
                  + Add New Saree
                </button>
              </div>
              <div className="bg-white border border-[#E8DDD0] overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F3ECE1] text-xs uppercase tracking-wider text-[#6E5A4F]">
                    <tr>
                      <th className="p-3">Product</th>
                      <th className="p-3">SKU</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Stock</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3ECE1]">
                    {filteredAdminProducts.map((p) => (
                      <tr key={p.id}>
                        <td className="p-3 flex items-center gap-3">
                          <div className="w-10 h-12 bg-[#F3ECE1] shrink-0 overflow-hidden">
                            <SmartImg src={p.images?.[0]} alt={p.name} />
                          </div>
                          <div>
                            <div className="font-medium text-[#2A1810]">{p.name}</div>
                            <div className="text-xs text-[#6E5A4F]">{p.categoryName}</div>
                          </div>
                        </td>
                        <td className="p-3 font-mono text-xs">{p.sku}</td>
                        <td className="p-3 tabular-nums">
                          {formatINR(p.offerPrice > 0 ? p.offerPrice : p.sellingPrice)}
                        </td>
                        <td className="p-3 tabular-nums">{p.stockQuantity}</td>
                        <td className="p-3 capitalize text-xs font-medium text-[#8E6526]">
                          {p.status}
                        </td>
                        <td className="p-3 text-right space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => {
                              setEditingProduct(p);
                              setTab('add-product');
                            }}
                            className="text-xs text-[#2A1810] underline cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={async () => {
                              const nextStatus = p.status === 'published' ? 'draft' : 'published';
                              await updateDoc(doc(db, 'products', p.id), {
                                status: nextStatus,
                                updatedAt: serverTimestamp(),
                              });
                              showToast(`Set to ${nextStatus}`, 'info');
                              await loadAdminData();
                              await refreshCatalogue();
                            }}
                            className="text-xs text-[#8E6526] underline cursor-pointer"
                          >
                            {p.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            onClick={async () => {
                              await deleteDoc(doc(db, 'products', p.id));
                              await deleteDoc(doc(db, 'inventory', p.id)).catch(() => undefined);
                              showToast('Product deleted', 'info');
                              await loadAdminData();
                              await refreshCatalogue();
                            }}
                            className="text-xs text-red-700 underline cursor-pointer"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. CATEGORIES */}
          {tab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 bg-white border border-[#E8DDD0] divide-y divide-[#F3ECE1]">
                {categories.map((c) => (
                  <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-serif text-xl text-[#2A1810]">{c.name}</p>
                      <p className="text-xs text-[#6E5A4F]">{c.description}</p>
                    </div>
                    <button
                      onClick={async () => {
                        await deleteDoc(doc(db, 'categories', c.id));
                        showToast('Category removed', 'info');
                        await loadAdminData();
                        await refreshCatalogue();
                      }}
                      className="text-xs text-red-700 hover:underline cursor-pointer shrink-0"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const id = slugify(newCatName);
                  if (!id) return;
                  await setDoc(doc(db, 'categories', id), {
                    name: newCatName.trim().slice(0, 80),
                    slug: id,
                    description: newCatDesc.trim().slice(0, 400),
                    imageUrl: '/src/assets/images/saree_maroon_gold_1798222547723.jpg',
                    featured: false,
                    sortOrder: categories.length + 1,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  });
                  setNewCatName('');
                  setNewCatDesc('');
                  showToast('Category added', 'success');
                  await loadAdminData();
                  await refreshCatalogue();
                }}
                className="lg:col-span-5 bg-white border border-[#E8DDD0] p-6 space-y-4 self-start"
              >
                <h3 className="font-serif text-2xl text-[#2A1810]">Add Category</h3>
                <input required placeholder="Category name" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
                <textarea rows={3} placeholder="Short description" value={newCatDesc} onChange={(e) => setNewCatDesc(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
                <button type="submit" className="w-full py-2.5 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer">
                  Save Category
                </button>
              </form>
            </div>
          )}

          {/* 5. ORDERS */}
          {tab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3 no-print">
                <input value={orderSearch} onChange={(e) => setOrderSearch(e.target.value)} placeholder="Search order #, customer..." className="bg-white border border-[#E8DDD0] px-3 py-2 text-sm w-64" />
                <select value={orderStatusFilter} onChange={(e) => setOrderStatusFilter(e.target.value)} className="bg-white border border-[#E8DDD0] px-3 py-2 text-sm">
                  {['All', 'Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="bg-white border border-[#E8DDD0] overflow-x-auto no-print">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F3ECE1] text-xs uppercase tracking-wider text-[#6E5A4F]">
                    <tr>
                      <th className="p-3">Order</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Total</th>
                      <th className="p-3">Payment</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Manage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3ECE1]">
                    {filteredAdminOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="p-3">
                          <div className="font-mono text-xs font-semibold">{o.orderNumber}</div>
                          <div className="text-xs text-[#6E5A4F]">{formatDate(o.createdAt)}</div>
                        </td>
                        <td className="p-3">
                          <div>{o.customerName}</div>
                          <div className="text-xs text-[#6E5A4F]">{o.customerPhone}</div>
                        </td>
                        <td className="p-3 tabular-nums font-medium">{formatINR(o.totalAmount)}</td>
                        <td className="p-3 text-xs">{o.paymentMethod} · {o.paymentStatus}</td>
                        <td className="p-3 text-xs font-medium text-[#8E6526]">{o.status}</td>
                        <td className="p-3 text-right">
                          <button onClick={() => setSelectedOrder(o)} className="text-xs underline text-[#2A1810] cursor-pointer">
                            Open / Invoice
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {selectedOrder && (
                <div className="bg-white border border-[#2A1810] p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E8DDD0] pb-4">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-[#8E6526]">Ushodaya Handlooms Invoice</p>
                      <h3 className="font-serif text-3xl text-[#2A1810]">Order {selectedOrder.orderNumber}</h3>
                      <p className="text-xs text-[#6E5A4F]">{formatDate(selectedOrder.createdAt)} · {selectedOrder.customerEmail}</p>
                    </div>
                    <div className="flex gap-2 no-print">
                      <button onClick={() => window.print()} className="px-4 py-2 border border-[#2A1810] text-xs uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer">
                        <Printer className="w-3.5 h-3.5" /> Print Invoice
                      </button>
                      <button onClick={() => setSelectedOrder(null)} className="px-3 py-2 border border-[#E8DDD0] text-xs cursor-pointer">
                        Close
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Ship To</p>
                      <p className="font-medium">{selectedOrder.customerName}</p>
                      <p className="text-[#6E5A4F]">
                        {selectedOrder.shippingAddress.line1}, {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} - {selectedOrder.shippingAddress.pincode}
                      </p>
                      <p className="text-[#6E5A4F] tabular-nums">{selectedOrder.customerPhone}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 no-print">
                      <div>
                        <label className="block text-[11px] uppercase text-[#6E5A4F] mb-1">Order Status</label>
                        <select
                          value={selectedOrder.status}
                          onChange={(e) => void handleUpdateOrder(selectedOrder, { status: e.target.value as OrderStatus })}
                          className="w-full border border-[#E8DDD0] px-2 py-1.5 text-xs"
                        >
                          {['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] uppercase text-[#6E5A4F] mb-1">Payment Status</label>
                        <select
                          value={selectedOrder.paymentStatus}
                          onChange={(e) => void handleUpdateOrder(selectedOrder, { paymentStatus: e.target.value as PaymentStatus })}
                          className="w-full border border-[#E8DDD0] px-2 py-1.5 text-xs"
                        >
                          {['Pending', 'Verified', 'Failed', 'Refunded'].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                      <input
                        placeholder="Tracking Number"
                        defaultValue={selectedOrder.trackingNumber}
                        onBlur={(e) => void handleUpdateOrder(selectedOrder, { trackingNumber: e.target.value })}
                        className="border border-[#E8DDD0] px-2 py-1.5 text-xs font-mono"
                      />
                      <input
                        placeholder="Courier Name"
                        defaultValue={selectedOrder.courierName}
                        onBlur={(e) => void handleUpdateOrder(selectedOrder, { courierName: e.target.value })}
                        className="border border-[#E8DDD0] px-2 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                  <div className="border-t border-[#E8DDD0] pt-4 space-y-2 text-sm">
                    {selectedOrder.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>{item.name} ({item.sku}) × {item.quantity}</span>
                        <span className="tabular-nums">{formatINR(item.unitPrice * item.quantity)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between pt-3 border-t border-[#E8DDD0] font-semibold">
                      <span>Total Payable</span>
                      <span className="tabular-nums">{formatINR(selectedOrder.totalAmount)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 6. CUSTOMERS */}
          {tab === 'customers' && (
            <div className="bg-white border border-[#E8DDD0] overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F3ECE1] text-xs uppercase tracking-wider text-[#6E5A4F]">
                  <tr>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Saved Addresses</th>
                    <th className="p-3">Wishlist Items</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE1]">
                  {customers.map((c) => (
                    <tr key={c.uid}>
                      <td className="p-3 font-medium">{c.displayName}</td>
                      <td className="p-3 text-xs text-[#6E5A4F]">{c.email}</td>
                      <td className="p-3 tabular-nums">{c.phone || '—'}</td>
                      <td className="p-3 tabular-nums">{c.addresses?.length || 0}</td>
                      <td className="p-3 tabular-nums">{c.wishlist?.length || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 7. INVENTORY (Admin-only purchase price) */}
          {tab === 'inventory' && (
            <div className="bg-white border border-[#E8DDD0] overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F3ECE1] text-xs uppercase tracking-wider text-[#6E5A4F]">
                  <tr>
                    <th className="p-3">Saree / SKU</th>
                    <th className="p-3">Batch</th>
                    <th className="p-3">Purchase Cost</th>
                    <th className="p-3">Stock Qty</th>
                    <th className="p-3 text-right">Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE1]">
                  {inventory.map((rec) => (
                    <tr key={rec.productId}>
                      <td className="p-3">
                        <div className="font-medium">{rec.productName}</div>
                        <div className="text-xs font-mono text-[#6E5A4F]">{rec.sku}</div>
                      </td>
                      <td className="p-3 text-xs font-mono">{rec.loomBatch}</td>
                      <td className="p-3 tabular-nums">{formatINR(rec.purchasePrice)}</td>
                      <td className={`p-3 tabular-nums font-medium ${rec.stockQuantity <= rec.lowStockThreshold ? 'text-red-700' : ''}`}>
                        {rec.stockQuantity}
                      </td>
                      <td className="p-3 text-right space-x-2">
                        <button
                          onClick={async () => {
                            const nextQty = rec.stockQuantity + 1;
                            await updateDoc(doc(db, 'inventory', rec.productId), { stockQuantity: nextQty, updatedAt: serverTimestamp() });
                            await updateDoc(doc(db, 'products', rec.productId), { stockQuantity: nextQty, updatedAt: serverTimestamp() });
                            await loadAdminData();
                          }}
                          className="px-2.5 py-1 border border-[#E8DDD0] text-xs cursor-pointer"
                        >
                          +1
                        </button>
                        <button
                          onClick={async () => {
                            const nextQty = Math.max(0, rec.stockQuantity - 1);
                            await updateDoc(doc(db, 'inventory', rec.productId), { stockQuantity: nextQty, updatedAt: serverTimestamp() });
                            await updateDoc(doc(db, 'products', rec.productId), { stockQuantity: nextQty, updatedAt: serverTimestamp() });
                            await loadAdminData();
                          }}
                          className="px-2.5 py-1 border border-[#E8DDD0] text-xs cursor-pointer"
                        >
                          −1
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 8. WHOLESALE ENQUIRIES */}
          {tab === 'wholesale' && (
            <div className="space-y-4">
              {enquiries.length === 0 ? (
                <p className="text-sm text-[#6E5A4F] bg-white border border-[#E8DDD0] p-8">
                  No wholesale enquiries received yet.
                </p>
              ) : (
                enquiries.map((enq) => (
                  <article key={enq.id} className="bg-white border border-[#E8DDD0] p-6 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-serif text-2xl text-[#2A1810]">{enq.businessName}</h3>
                        <p className="text-xs text-[#6E5A4F]">
                          {enq.customerName} · {enq.mobile} · {enq.email} · {enq.city}, {enq.state}
                        </p>
                      </div>
                      <select
                        value={enq.status}
                        onChange={async (e) => {
                          await updateDoc(doc(db, 'wholesaleEnquiries', enq.id), {
                            status: e.target.value as EnquiryStatus,
                            updatedAt: serverTimestamp(),
                          });
                          showToast('Enquiry status updated', 'success');
                          await loadAdminData();
                        }}
                        className="border border-[#E8DDD0] px-3 py-1.5 text-xs bg-white"
                      >
                        {['New', 'Contacted', 'Quoted', 'Closed'].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <p className="text-sm text-[#2A1810]">
                      Requested: <strong>{enq.quantityRequired} pcs</strong> of {enq.sareeType}
                    </p>
                    {enq.message && <p className="text-sm text-[#6E5A4F]">{enq.message}</p>}
                  </article>
                ))
              )}
            </div>
          )}

          {/* 9. COUPONS */}
          {tab === 'coupons' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 bg-white border border-[#E8DDD0] divide-y divide-[#F3ECE1]">
                {coupons.map((c) => (
                  <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#2A1810]">{c.code}</p>
                      <p className="text-xs text-[#6E5A4F]">{c.description}</p>
                    </div>
                    <button
                      onClick={async () => {
                        await deleteDoc(doc(db, 'coupons', c.id));
                        await loadAdminData();
                      }}
                      className="text-xs text-red-700 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const code = newCoupon.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
                  if (code.length < 3) return;
                  await setDoc(doc(db, 'coupons', code), {
                    ...newCoupon,
                    code,
                    active: true,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  });
                  setNewCoupon({ ...newCoupon, code: '', description: '' });
                  showToast(`Coupon ${code} created`, 'success');
                  await loadAdminData();
                }}
                className="lg:col-span-5 bg-white border border-[#E8DDD0] p-6 space-y-3 self-start"
              >
                <h3 className="font-serif text-2xl text-[#2A1810]">Create Coupon</h3>
                <input required placeholder="CODE (e.g. FESTIVE15)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm font-mono uppercase" />
                <input required placeholder="Description" value={newCoupon.description} onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
                <div className="grid grid-cols-2 gap-3">
                  <select value={newCoupon.discountType} onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value as 'percent' | 'fixed' })} className="border border-[#E8DDD0] px-3 py-2 text-sm">
                    <option value="percent">Percent (%)</option>
                    <option value="fixed">Fixed (₹)</option>
                  </select>
                  <input type="number" min={1} value={newCoupon.discountValue} onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })} className="border border-[#E8DDD0] px-3 py-2 text-sm tabular-nums" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" min={0} placeholder="Min Order" value={newCoupon.minOrderAmount} onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: Number(e.target.value) })} className="border border-[#E8DDD0] px-3 py-2 text-sm tabular-nums" />
                  <input type="number" min={0} placeholder="Max Discount" value={newCoupon.maxDiscount} onChange={(e) => setNewCoupon({ ...newCoupon, maxDiscount: Number(e.target.value) })} className="border border-[#E8DDD0] px-3 py-2 text-sm tabular-nums" />
                </div>
                <button type="submit" className="w-full py-2.5 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer">
                  Save Coupon
                </button>
              </form>
            </div>
          )}

          {/* 10. BANNERS */}
          {tab === 'banners' && (
            <div className="space-y-4">
              {banners.map((b) => (
                <div key={b.id} className="bg-white border border-[#E8DDD0] p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                  <div className="md:col-span-3 aspect-[16/9] bg-[#F3ECE1] overflow-hidden">
                    <SmartImg src={b.imageUrl} alt={b.title} />
                  </div>
                  <div className="md:col-span-7 space-y-2">
                    <p className="text-[11px] uppercase tracking-wider text-[#8E6526]">{b.placement}</p>
                    <input
                      defaultValue={b.title}
                      onBlur={async (e) => {
                        await updateDoc(doc(db, 'banners', b.id), { title: e.target.value, updatedAt: serverTimestamp() });
                        await refreshCatalogue();
                      }}
                      className="w-full border border-[#E8DDD0] px-3 py-1.5 font-serif text-xl"
                    />
                    <input
                      defaultValue={b.subtitle}
                      onBlur={async (e) => {
                        await updateDoc(doc(db, 'banners', b.id), { subtitle: e.target.value, updatedAt: serverTimestamp() });
                        await refreshCatalogue();
                      }}
                      className="w-full border border-[#E8DDD0] px-3 py-1.5 text-xs text-[#6E5A4F]"
                    />
                  </div>
                  <div className="md:col-span-2 text-right">
                    <button
                      onClick={async () => {
                        await updateDoc(doc(db, 'banners', b.id), { isActive: !b.isActive, updatedAt: serverTimestamp() });
                        await loadAdminData();
                        await refreshCatalogue();
                      }}
                      className="px-4 py-2 border border-[#2A1810] text-xs uppercase tracking-wider cursor-pointer"
                    >
                      {b.isActive ? 'Active' : 'Hidden'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 11. REVIEWS */}
          {tab === 'reviews' && (
            <div className="space-y-3">
              {reviews.length === 0 ? (
                <p className="text-sm text-[#6E5A4F] bg-white border border-[#E8DDD0] p-8">
                  No customer reviews submitted yet.
                </p>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="bg-white border border-[#E8DDD0] p-5 flex flex-wrap justify-between gap-4">
                    <div className="space-y-1 max-w-2xl">
                      <p className="font-serif text-xl text-[#2A1810]">
                        {r.title} <span className="text-sm text-[#B88A44]">({r.rating}/5)</span>
                      </p>
                      <p className="text-sm text-[#3E2418]">{r.comment}</p>
                      <p className="text-xs text-[#6E5A4F]">
                        {r.customerName} · {r.productName} · {r.isApproved ? 'Published' : 'Hidden'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 self-start">
                      <button
                        onClick={async () => {
                          await updateDoc(doc(db, 'reviews', r.id), { isApproved: !r.isApproved });
                          await loadAdminData();
                          await refreshCatalogue();
                        }}
                        className="text-xs underline text-[#8E6526] cursor-pointer"
                      >
                        {r.isApproved ? 'Hide' : 'Approve'}
                      </button>
                      <button
                        onClick={async () => {
                          await deleteDoc(doc(db, 'reviews', r.id));
                          await loadAdminData();
                          await refreshCatalogue();
                        }}
                        className="text-xs text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 12. REPORTS */}
          {tab === 'reports' && (
            <div className="bg-white border border-[#E8DDD0] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-3xl text-[#2A1810]">Sales Report</h2>
                <button onClick={handleExportCsv} className="px-5 py-2 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer">
                  Export Orders CSV
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
                <div className="border border-[#E8DDD0] p-4">
                  <p className="text-xs uppercase text-[#6E5A4F]">Gross Revenue</p>
                  <p className="font-serif text-3xl text-[#2A1810]">{formatINR(metrics.revenue)}</p>
                </div>
                <div className="border border-[#E8DDD0] p-4">
                  <p className="text-xs uppercase text-[#6E5A4F]">Average Order Value</p>
                  <p className="font-serif text-3xl text-[#2A1810]">
                    {formatINR(metrics.totalOrders ? metrics.revenue / metrics.totalOrders : 0)}
                  </p>
                </div>
                <div className="border border-[#E8DDD0] p-4">
                  <p className="text-xs uppercase text-[#6E5A4F]">Total Wholesale Leads</p>
                  <p className="font-serif text-3xl text-[#2A1810]">{enquiries.length}</p>
                </div>
              </div>
            </div>
          )}

          {/* 13. SETTINGS */}
          {tab === 'settings' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await setDoc(doc(db, 'settings', 'store'), {
                  ...settingsForm,
                  updatedAt: serverTimestamp(),
                });
                showToast('Website settings updated', 'success');
                await refreshCatalogue();
              }}
              className="max-w-2xl bg-white border border-[#E8DDD0] p-6 space-y-4"
            >
              <h2 className="font-serif text-3xl text-[#2A1810]">Website Settings</h2>
              <input value={settingsForm.announcementText} onChange={(e) => setSettingsForm({ ...settingsForm, announcementText: e.target.value })} placeholder="Announcement Bar Text" className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <input value={settingsForm.tagline} onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })} placeholder="Primary Tagline" className="border border-[#E8DDD0] px-3 py-2 text-sm" />
                <input value={settingsForm.secondaryTagline} onChange={(e) => setSettingsForm({ ...settingsForm, secondaryTagline: e.target.value })} placeholder="Secondary Tagline" className="border border-[#E8DDD0] px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="number" value={settingsForm.freeShippingThreshold} onChange={(e) => setSettingsForm({ ...settingsForm, freeShippingThreshold: Number(e.target.value) })} placeholder="Free Shipping Above ₹" className="border border-[#E8DDD0] px-3 py-2 text-sm tabular-nums" />
                <input type="number" value={settingsForm.standardShippingFee} onChange={(e) => setSettingsForm({ ...settingsForm, standardShippingFee: Number(e.target.value) })} placeholder="Standard Shipping ₹" className="border border-[#E8DDD0] px-3 py-2 text-sm tabular-nums" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input value={settingsForm.whatsappNumber} onChange={(e) => setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })} placeholder="WhatsApp Number" className="border border-[#E8DDD0] px-3 py-2 text-sm tabular-nums" />
                <input value={settingsForm.supportPhone} onChange={(e) => setSettingsForm({ ...settingsForm, supportPhone: e.target.value })} placeholder="Support Phone" className="border border-[#E8DDD0] px-3 py-2 text-sm tabular-nums" />
              </div>
              <input value={settingsForm.supportEmail} onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })} placeholder="Support Email" className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
              <textarea rows={2} value={settingsForm.loomAddress} onChange={(e) => setSettingsForm({ ...settingsForm, loomAddress: e.target.value })} placeholder="Loom Address" className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
              <button type="submit" className="px-7 py-3 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer">
                Save Website Settings
              </button>
            </form>
          )}

          {/* 14. ADMIN PROFILE */}
          {tab === 'profile' && (
            <div className="max-w-xl bg-white border border-[#E8DDD0] p-6 space-y-5">
              <div>
                <h2 className="font-serif text-3xl text-[#2A1810]">Administrator Profile</h2>
                <p className="text-sm text-[#6E5A4F] mt-1">{user.displayName} · {user.email}</p>
              </div>
              <div className="pt-4 border-t border-[#E8DDD0] space-y-3">
                <h3 className="font-serif text-xl text-[#2A1810]">Initial Catalogue Setup</h3>
                <p className="text-xs text-[#6E5A4F] leading-relaxed">
                  Publish our starter set of 8 Gadwal Pattu and traditional silk saree listings, 10 categories, banners, coupons, and store settings into your live Firestore database.
                </p>
                <button
                  onClick={() => void handleSeedCatalogue()}
                  disabled={seeding}
                  className="px-5 py-2.5 bg-[#B88A44] text-[#2A1810] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  {seeding ? 'Publishing...' : 'Publish Demo Catalogue to Firestore'}
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
