import React, { useMemo, useState, useEffect } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export const ShopPage: React.FC = () => {
  const { products, categories, search, navigate } = useStore();

  const params = useMemo(() => new URLSearchParams(search), [search]);
  const [queryText, setQueryText] = useState(params.get('q') || '');
  const [categorySlug, setCategorySlug] = useState(params.get('category') || 'all');
  const [colourFilter, setColourFilter] = useState('all');
  const [fabricFilter, setFabricFilter] = useState('all');
  const [occasionFilter, setOccasionFilter] = useState('all');
  const [priceCap, setPriceCap] = useState(40000);
  const [quickFilter, setQuickFilter] = useState(params.get('filter') || 'all');
  const [sortBy, setSortBy] = useState(params.get('sort') || 'featured');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams(search);
    setQueryText(p.get('q') || '');
    setCategorySlug(p.get('category') || 'all');
    setQuickFilter(p.get('filter') || 'all');
    setSortBy(p.get('sort') || 'featured');
  }, [search]);

  const colours = useMemo(
    () => Array.from(new Set(products.map((p) => p.colour).filter(Boolean))).sort(),
    [products]
  );
  const fabrics = useMemo(
    () => Array.from(new Set(products.map((p) => p.silkType).filter(Boolean))).sort(),
    [products]
  );
  const occasions = useMemo(
    () => Array.from(new Set(products.map((p) => p.occasion).filter(Boolean))).sort(),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const list = products.filter((p) => {
      const price = p.offerPrice > 0 ? p.offerPrice : p.sellingPrice;
      if (price > priceCap) return false;
      if (categorySlug !== 'all' && p.categoryId !== categorySlug) {
        const matchedCat = categories.find((c) => c.slug === categorySlug);
        if (!matchedCat || p.categoryId !== matchedCat.id) return false;
      }
      if (colourFilter !== 'all' && p.colour !== colourFilter) return false;
      if (fabricFilter !== 'all' && p.silkType !== fabricFilter) return false;
      if (occasionFilter !== 'all' && p.occasion !== occasionFilter) return false;
      if (quickFilter === 'new' && !p.newArrival) return false;
      if (quickFilter === 'sale' && !(p.offerPrice > 0 && p.offerPrice < p.sellingPrice)) return false;
      if (quickFilter === 'featured' && !p.featured) return false;
      if (q) {
        const haystack = `${p.name} ${p.sku} ${p.categoryName} ${p.colour} ${p.sareeType} ${p.occasion} ${p.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const pa = a.offerPrice > 0 ? a.offerPrice : a.sellingPrice;
      const pb = b.offerPrice > 0 ? b.offerPrice : b.sellingPrice;
      switch (sortBy) {
        case 'price-asc':
          return pa - pb;
        case 'price-desc':
          return pb - pa;
        case 'best':
          return (b.soldCount || 0) - (a.soldCount || 0);
        case 'discount':
          return (b.discountPercent || 0) - (a.discountPercent || 0);
        default:
          return Number(b.newArrival) - Number(a.newArrival);
      }
    });
  }, [
    categories,
    colourFilter,
    categorySlug,
    fabricFilter,
    occasionFilter,
    priceCap,
    products,
    queryText,
    quickFilter,
    sortBy,
  ]);

  const resetFilters = () => {
    setQueryText('');
    setCategorySlug('all');
    setColourFilter('all');
    setFabricFilter('all');
    setOccasionFilter('all');
    setPriceCap(40000);
    setQuickFilter('all');
    setSortBy('featured');
    navigate('/shop');
  };

  return (
    <div className="bg-[#FAF6F0] min-h-[70vh]">
      {/* Page Title Band */}
      <div className="bg-[#F3ECE1] border-b border-[#E8DDD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <p className="text-xs uppercase tracking-[0.16em] text-[#8E6526] mb-2">
            Ushodaya Handlooms Catalogue
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#2A1810] mb-2">
            {categorySlug !== 'all'
              ? categories.find((c) => c.slug === categorySlug)?.name || 'Handloom Sarees'
              : quickFilter === 'new'
              ? 'New Arrivals'
              : quickFilter === 'sale'
              ? 'Seasonal Offers'
              : 'All Handloom Sarees'}
          </h1>
          <p className="text-sm text-[#6E5A4F]">
            Showing <span className="tabular-nums font-medium text-[#2A1810]">{filteredProducts.length}</span> drapes direct from our weaving cluster.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#E8DDD0] mb-8">
          {/* Interactive filter tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3ECE1] border border-[#E8DDD0] self-start">
            {[
              { id: 'all', label: 'All' },
              { id: 'new', label: 'New Arrivals' },
              { id: 'featured', label: 'Featured' },
              { id: 'sale', label: 'On Sale' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setQuickFilter(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  quickFilter === tab.id
                    ? 'bg-[#2A1810] text-[#FAF6F0]'
                    : 'text-[#3E2418] hover:text-[#2A1810]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-[#6E5A4F] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Filter by name, colour, SKU..."
                className="w-full bg-white border border-[#E8DDD0] pl-9 pr-3 py-2 text-sm text-[#2A1810] focus:outline-none focus:border-[#B88A44]"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
              className="bg-white border border-[#E8DDD0] px-3 py-2 text-sm text-[#2A1810] focus:outline-none focus:border-[#B88A44]"
            >
              <option value="featured">Sort: Newest</option>
              <option value="best">Sort: Best Sellers</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="discount">Highest Discount</option>
            </select>

            <button
              onClick={() => setFiltersOpen((o) => !o)}
              className="lg:hidden px-3.5 py-2 border border-[#2A1810] text-xs uppercase tracking-wider flex items-center gap-2 text-[#2A1810]"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filters
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Sidebar Filters */}
          <aside
            className={`lg:col-span-3 space-y-6 ${
              filtersOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#E8DDD0] pb-2">
              <h2 className="font-serif text-2xl text-[#2A1810]">Refine</h2>
              <button
                onClick={resetFilters}
                className="text-xs text-[#8E6526] hover:text-[#2A1810] cursor-pointer"
              >
                Reset all
              </button>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-[#6E5A4F] mb-2">
                Category
              </label>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="w-full bg-white border border-[#E8DDD0] px-3 py-2 text-sm text-[#2A1810]"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-[#6E5A4F] mb-2">
                Colour
              </label>
              <select
                value={colourFilter}
                onChange={(e) => setColourFilter(e.target.value)}
                className="w-full bg-white border border-[#E8DDD0] px-3 py-2 text-sm text-[#2A1810]"
              >
                <option value="all">All Colours</option>
                {colours.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-[#6E5A4F] mb-2">
                Weave / Fabric
              </label>
              <select
                value={fabricFilter}
                onChange={(e) => setFabricFilter(e.target.value)}
                className="w-full bg-white border border-[#E8DDD0] px-3 py-2 text-sm text-[#2A1810]"
              >
                <option value="all">All Weaves</option>
                {fabrics.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-[#6E5A4F] mb-2">
                Occasion
              </label>
              <select
                value={occasionFilter}
                onChange={(e) => setOccasionFilter(e.target.value)}
                className="w-full bg-white border border-[#E8DDD0] px-3 py-2 text-sm text-[#2A1810]"
              >
                <option value="all">All Occasions</option>
                {occasions.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs uppercase tracking-[0.12em] text-[#6E5A4F] mb-2">
                <span>Max Price</span>
                <span className="tabular-nums text-[#2A1810] font-medium">₹{priceCap.toLocaleString('en-IN')}</span>
              </div>
              <input
                type="range"
                min={3000}
                max={40000}
                step={500}
                value={priceCap}
                onChange={(e) => setPriceCap(Number(e.target.value))}
                className="w-full accent-[#B88A44]"
              />
            </div>

            <button
              onClick={() => setFiltersOpen(false)}
              className="lg:hidden w-full py-2.5 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider flex items-center justify-center gap-2"
            >
              <X className="w-4 h-4" /> Apply Filters
            </button>
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {filteredProducts.length === 0 ? (
              <div className="bg-white border border-[#E8DDD0] p-12 text-center">
                <p className="font-serif text-3xl text-[#2A1810] mb-2">No sarees match these filters</p>
                <p className="text-sm text-[#6E5A4F] mb-6">
                  Try clearing a filter or broadening your price range.
                </p>
                <button
                  onClick={resetFilters}
                  className="px-6 py-2.5 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
