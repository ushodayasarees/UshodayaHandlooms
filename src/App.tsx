import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { QuickViewModal } from './components/QuickViewModal';
import { ToastContainer } from './components/ToastContainer';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { WholesalePage } from './pages/WholesalePage';
import { AccountPage } from './pages/AccountPage';
import { WishlistPage } from './pages/WishlistPage';
import { AdminPage } from './pages/AdminPage';

const AppRouter: React.FC = () => {
  const { pathname } = useStore();

  // Dedicated protected Admin Panel at /admin
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <>
        <AdminPage />
        <ToastContainer />
      </>
    );
  }

  let view: React.ReactNode = <HomePage />;
  if (pathname === '/shop') {
    view = <ShopPage />;
  } else if (pathname.startsWith('/product/')) {
    const slug = decodeURIComponent(pathname.replace('/product/', '').split('/')[0] || '');
    view = <ProductDetailPage slug={slug} />;
  } else if (pathname === '/cart') {
    view = <CartPage />;
  } else if (pathname === '/checkout') {
    view = <CheckoutPage />;
  } else if (pathname === '/wholesale') {
    view = <WholesalePage />;
  } else if (pathname === '/account') {
    view = <AccountPage />;
  } else if (pathname === '/wishlist') {
    view = <WishlistPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] text-[#2A1810]">
      <Header />
      <main className="flex-1">{view}</main>
      <Footer />
      <CartDrawer />
      <QuickViewModal />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppRouter />
      </StoreProvider>
    </ErrorBoundary>
  );
}
