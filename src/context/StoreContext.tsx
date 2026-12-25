import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  PRIMARY_ADMIN_EMAIL,
} from '../lib/firebase';
import {
  DEFAULT_SETTINGS,
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
} from '../lib/seedData';
import {
  Banner,
  CartItem,
  Category,
  Product,
  Review,
  StoreSettings,
  UserProfile,
} from '../types/store';

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  // Navigation
  pathname: string;
  search: string;
  navigate: (to: string) => void;

  // Auth
  user: User | null;
  userProfile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;

  // Storefront Data
  products: Product[];
  categories: Category[];
  banners: Banner[];
  reviews: Review[];
  settings: StoreSettings;
  dataLoaded: boolean;
  isUsingFallbackCatalogue: boolean;
  refreshCatalogue: () => Promise<void>;

  // Cart
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number, openDrawer?: boolean) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;

  // Wishlist
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;

  // Quick View
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;

  // Toasts
  toasts: ToastMessage[];
  showToast: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'ushodaya_cart_v1';
const WISHLIST_STORAGE_KEY = 'ushodaya_wishlist_v1';

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const [search, setSearch] = useState<string>(() => window.location.search || '');

  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [products, setProducts] = useState<Product[]>(() =>
    SEED_PRODUCTS.map(({ purchasePrice: _p, loomBatch: _l, ...rest }) => rest)
  );
  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES);
  const [banners, setBanners] = useState<Banner[]>(SEED_BANNERS);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [isUsingFallbackCatalogue, setIsUsingFallbackCatalogue] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((to: string) => {
    const [nextPath, nextSearch = ''] = to.split('?');
    const normalizedPath = nextPath.startsWith('/') ? nextPath : `/${nextPath}`;
    const formattedSearch = nextSearch ? `?${nextSearch}` : '';
    window.history.pushState({}, '', `${normalizedPath}${formattedSearch}`);
    setPathname(normalizedPath);
    setSearch(formattedSearch);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname || '/');
      setSearch(window.location.search || '');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage errors
    }
  }, [wishlistIds]);

  const loadUserProfile = useCallback(async (firebaseUser: User) => {
    const userPath = 'users';
    try {
      const ref = doc(db, userPath, firebaseUser.uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const profile = snap.data() as UserProfile;
        setUserProfile(profile);
        setWishlistIds(Array.isArray(profile.wishlist) ? profile.wishlist : []);
      } else if (firebaseUser.emailVerified) {
        const newProfile: UserProfile = {
          uid: firebaseUser.uid,
          displayName: (firebaseUser.displayName || 'Valued Customer').slice(0, 120),
          email: firebaseUser.email || '',
          wishlist: [],
          addresses: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(ref, newProfile);
        setUserProfile(newProfile);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `${userPath}/${firebaseUser.uid}`);
    }
  }, []);

  const refreshUserProfile = useCallback(async () => {
    if (user) {
      await loadUserProfile(user);
    }
  }, [user, loadUserProfile]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const emailMatch =
          firebaseUser.email === PRIMARY_ADMIN_EMAIL && firebaseUser.emailVerified === true;
        let adminDocMatch = false;
        if (!emailMatch && firebaseUser.emailVerified) {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
            adminDocMatch = adminSnap.exists();
          } catch {
            adminDocMatch = false;
          }
        }
        setIsAdmin(emailMatch || adminDocMatch);
        try {
          await loadUserProfile(firebaseUser);
        } catch {
          // surfaced in console by handleFirestoreError
        }
      } else {
        setIsAdmin(false);
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadUserProfile]);

  const refreshCatalogue = useCallback(async () => {
    try {
      const [prodSnap, catSnap, banSnap, revSnap, setSnap] = await Promise.allSettled([
        getDocs(query(collection(db, 'products'), where('status', '==', 'published'), limit(100))),
        getDocs(query(collection(db, 'categories'), limit(50))),
        getDocs(query(collection(db, 'banners'), limit(20))),
        getDocs(query(collection(db, 'reviews'), where('isApproved', '==', true), limit(40))),
        getDoc(doc(db, 'settings', 'store')),
      ]);

      if (prodSnap.status === 'fulfilled' && !prodSnap.value.empty) {
        const loaded = prodSnap.value.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Product, 'id'>),
        }));
        setProducts(loaded);
        setIsUsingFallbackCatalogue(false);
      } else {
        setProducts(SEED_PRODUCTS.map(({ purchasePrice: _p, loomBatch: _l, ...rest }) => rest));
        setIsUsingFallbackCatalogue(true);
      }

      if (catSnap.status === 'fulfilled' && !catSnap.value.empty) {
        const loadedCats = catSnap.value.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        setCategories(loadedCats);
      }

      if (banSnap.status === 'fulfilled' && !banSnap.value.empty) {
        const loadedBanners = banSnap.value.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Banner, 'id'>) }))
          .filter((b) => b.isActive)
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        if (loadedBanners.length > 0) setBanners(loadedBanners);
      }

      if (revSnap.status === 'fulfilled') {
        setReviews(
          revSnap.value.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Review, 'id'>),
          }))
        );
      }

      if (setSnap.status === 'fulfilled' && setSnap.value.exists()) {
        setSettings(setSnap.value.data() as StoreSettings);
      }
    } finally {
      setDataLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refreshCatalogue();
  }, [refreshCatalogue]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in to Ushodaya Handlooms', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Could not sign in. Please try again.', 'error');
      }
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    showToast('Signed out', 'info');
    if (pathname.startsWith('/admin')) {
      navigate('/');
    }
  }, [navigate, pathname, showToast]);

  const addToCart = useCallback(
    (product: Product, quantity = 1, openDrawer = true) => {
      if (product.stockQuantity <= 0) {
        showToast('This saree is currently out of stock.', 'error');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.product.id === product.id);
        if (existing) {
          const nextQty = Math.min(product.stockQuantity, existing.quantity + quantity);
          return prev.map((i) =>
            i.product.id === product.id ? { ...i, quantity: nextQty } : i
          );
        }
        return [...prev, { product, quantity: Math.min(product.stockQuantity, quantity) }];
      });
      showToast(`Added "${product.name}" to your bag`, 'success');
      if (openDrawer) setCartOpen(true);
    },
    [showToast]
  );

  const updateCartQty = useCallback((productId: string, quantity: number) => {
    setCart((prev) => {
      if (quantity <= 0) return prev.filter((i) => i.product.id !== productId);
      return prev.map((i) =>
        i.product.id === productId
          ? { ...i, quantity: Math.min(i.product.stockQuantity || 99, quantity) }
          : i
      );
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlistIds.includes(productId);
      const next = exists
        ? wishlistIds.filter((id) => id !== productId)
        : [...wishlistIds.slice(0, 49), productId];
      setWishlistIds(next);
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist', 'info');

      if (user && user.emailVerified && userProfile) {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            wishlist: next,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
        }
      }
    },
    [showToast, user, userProfile, wishlistIds]
  );

  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () =>
      cart.reduce((acc, item) => {
        const price = item.product.offerPrice > 0 ? item.product.offerPrice : item.product.sellingPrice;
        return acc + price * item.quantity;
      }, 0),
    [cart]
  );

  const value: StoreContextValue = {
    pathname,
    search,
    navigate,
    user,
    userProfile,
    authReady,
    isAdmin,
    signInWithGoogle,
    signOutUser,
    refreshUserProfile,
    products,
    categories,
    banners,
    reviews,
    settings,
    dataLoaded,
    isUsingFallbackCatalogue,
    refreshCatalogue,
    cart,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    wishlistIds,
    toggleWishlist,
    quickViewProduct,
    setQuickViewProduct,
    toasts,
    showToast,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
