import React, { useState } from 'react';
import {
  Heart,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const Header: React.FC = () => {
  const {
    pathname,
    navigate,
    settings,
    cartCount,
    setCartOpen,
    wishlistIds,
    user,
    isAdmin,
  } = useStore();

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  const navItems = [
    { label: 'Home', path: '/' },
    { label: 'Shop', path: '/shop' },
    { label: 'Gadwal', path: '/shop?category=gadwal-pattu-sarees' },
    { label: 'Wedding', path: '/shop?category=wedding-sarees' },
    { label: 'Wholesale', path: '/wholesale' },
  ];

  const mobileCategories = [
    { label: 'New Arrivals', path: '/shop?filter=new' },
    { label: 'Gadwal Pattu Sarees', path: '/shop?category=gadwal-pattu-sarees' },
    { label: 'Pure Silk Sarees', path: '/shop?category=pure-silk-sarees' },
    { label: 'Traditional Pattu', path: '/shop?category=traditional-pattu-sarees' },
    { label: 'Wedding Collection', path: '/shop?category=wedding-sarees' },
    { label: 'Designer Sarees', path: '/shop?category=designer-sarees' },
    { label: 'Cotton Sarees', path: '/shop?category=cotton-sarees' },
    { label: 'Sale', path: '/shop?filter=sale' },
  ];

  return (
    <div className="sticky top-0 z-40 no-print">
      {/* Slim Dismissible Announcement Bar */}
      {!bannerDismissed && (
        <div className="bg-[#2A1810] text-[#FAF6F0] px-4 h-8 flex items-center justify-center relative text-[11px] tracking-[0.08em]">
          <p className="truncate pr-6 text-center">{settings.announcementText}</p>
          <button
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 text-[#DFC394] hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main 3-Zone Header */}
      <header className="bg-[#FAF6F0]/95 backdrop-blur-sm border-b border-[#E8DDD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Mobile menu button + Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden p-2 -ml-2 text-[#2A1810] hover:text-[#8E6526] cursor-pointer"
            >
              <Menu className="w-5 h-5" strokeWidth={1.6} />
            </button>
            <button
              onClick={() => navigate('/')}
              className="font-serif text-lg sm:text-xl font-semibold tracking-[0.14em] text-[#2A1810] whitespace-nowrap shrink-0 cursor-pointer"
            >
              USHODAYA HANDLOOMS
            </button>
          </div>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm text-[#3E2418]">
            {navItems.map((item) => {
              const isActive =
                item.path === '/'
                  ? pathname === '/'
                  : item.path === '/wholesale'
                  ? pathname === '/wholesale'
                  : item.path === '/shop' && pathname === '/shop';
              return (
                <button
                  key={item.label}
                  onClick={() => navigate(item.path)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[#B88A44] text-[#2A1810] font-medium'
                      : 'border-transparent hover:border-[#B88A44]/60 hover:text-[#2A1810]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Functional utility actions */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search sarees"
              className="p-2 text-[#2A1810] hover:text-[#8E6526] transition-colors cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>

            <button
              onClick={() => navigate('/wishlist')}
              aria-label="Wishlist"
              className="relative hidden sm:flex p-2 text-[#2A1810] hover:text-[#8E6526] transition-colors cursor-pointer"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.6} />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1 right-0.5 text-[10px] font-semibold tabular-nums bg-[#B88A44] text-white w-4 h-4 rounded-full flex items-center justify-center">
                  {wishlistIds.length}
                </span>
              )}
            </button>

            <button
              onClick={() => navigate('/account')}
              aria-label={user ? 'My account' : 'Sign in'}
              className="p-2 text-[#2A1810] hover:text-[#8E6526] transition-colors cursor-pointer"
            >
              <UserIcon className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>

            {isAdmin && (
              <button
                onClick={() => navigate('/admin')}
                aria-label="Admin dashboard"
                title="Admin Dashboard"
                className="hidden sm:flex p-2 text-[#8E6526] hover:text-[#2A1810] transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={1.7} />
              </button>
            )}

            <button
              onClick={() => setCartOpen(true)}
              aria-label="Shopping bag"
              className="relative p-2 text-[#2A1810] hover:text-[#8E6526] transition-colors cursor-pointer flex items-center gap-1"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} />
              {cartCount > 0 && (
                <span className="text-[11px] font-semibold tabular-nums bg-[#2A1810] text-[#FAF6F0] min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Inline Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#E8DDD0] bg-white">
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3"
            >
              <Search className="w-4 h-4 text-[#6E5A4F] shrink-0" />
              <input
                autoFocus
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Gadwal pattu, bridal ivory, emerald, SKU..."
                className="flex-1 bg-transparent text-sm text-[#2A1810] placeholder:text-[#6E5A4F]/70 focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#2A1810] text-[#FAF6F0] text-xs font-medium tracking-wider uppercase hover:bg-[#3E2418] transition-colors cursor-pointer whitespace-nowrap"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1 text-[#6E5A4F] hover:text-[#2A1810] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#2A1810]/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-80 max-w-[85vw] bg-[#FAF6F0] h-full flex flex-col border-r border-[#E8DDD0] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8DDD0]">
              <span className="font-serif text-lg font-semibold tracking-[0.12em] text-[#2A1810]">
                USHODAYA
              </span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 text-[#2A1810] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSearchSubmit} className="p-4 border-b border-[#E8DDD0]">
              <div className="flex items-center border border-[#E8DDD0] bg-white px-3 py-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search sarees..."
                  className="flex-1 text-sm bg-transparent focus:outline-none text-[#2A1810]"
                />
                <button type="submit" aria-label="Search" className="text-[#6E5A4F]">
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </form>

            <nav className="p-5 space-y-5 flex-1">
              <div>
                <div className="text-[11px] uppercase tracking-[0.12em] text-[#6E5A4F] mb-3">
                  Explore
                </div>
                <div className="flex flex-col gap-3">
                  {navItems.map((item) => (
                    <button
                      key={item.label}
                      onClick={() => {
                        setMobileMenuOpen(false);
                        navigate(item.path);
                      }}
                      className="text-left text-base font-serif text-[#2A1810] hover:text-[#8E6526]"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#E8DDD0]">
                <div className="text-[11px] uppercase tracking-[0.12em] text-[#6E5A4F] mb-3">
                  Collections
                </div>
                <div className="flex flex-col gap-2.5 text-sm text-[#3E2418]">
                  {mobileCategories.map((cat) => (
                    <button
                      key={cat.label}
                      onClick={() => {
                        setMobileMenuOpen(false);
                        navigate(cat.path);
                      }}
                      className="text-left hover:text-[#8E6526]"
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#E8DDD0] flex flex-col gap-3 text-sm text-[#2A1810]">
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/wishlist');
                  }}
                  className="text-left hover:text-[#8E6526]"
                >
                  Wishlist ({wishlistIds.length})
                </button>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/account');
                  }}
                  className="text-left hover:text-[#8E6526]"
                >
                  {user ? 'My Account & Orders' : 'Sign In'}
                </button>
                {isAdmin && (
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/admin');
                    }}
                    className="text-left text-[#8E6526] font-medium"
                  >
                    Admin Dashboard
                  </button>
                )}
              </div>
            </nav>
          </aside>
        </div>
      )}
    </div>
  );
};
