import React, { useMemo } from 'react';
import { ArrowRight, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ASSETS } from '../lib/seedData';
import { ProductCard } from '../components/ProductCard';
import { SmartImg } from '../components/SmartImg';
import { formatDate } from '../lib/firebase';

export const HomePage: React.FC = () => {
  const { navigate, products, categories, banners, reviews, settings } = useStore();

  const heroBanner = banners.find((b) => b.placement === 'hero') || {
    title: 'Authentic Gadwal Pattu Sarees',
    subtitle: 'Experience the beauty of traditional handloom craftsmanship.',
    ctaText: 'Shop Now',
    ctaLink: '/shop',
    imageUrl: ASSETS.heroBanner,
  };

  const manufacturerBanner = banners.find((b) => b.placement === 'manufacturer') || {
    title: 'Buy Direct From The Manufacturer',
    subtitle: 'Discover authentic Gadwal handloom sarees crafted with traditional artistry.',
    ctaText: 'Explore Collection',
    ctaLink: '/shop?category=gadwal-pattu-sarees',
    imageUrl: ASSETS.loomCraft,
  };

  const weddingBanner = banners.find((b) => b.placement === 'wedding') || {
    title: 'The Wedding & Bridal Edit',
    subtitle: 'Timeless ivory, crimson, and temple-gold drapes crafted on our family looms.',
    ctaText: 'View Wedding Collection',
    ctaLink: '/shop?category=wedding-sarees',
    imageUrl: ASSETS.ivoryBridal,
  };

  const featuredCategories = useMemo(() => categories.slice(0, 4), [categories]);
  const secondaryCategories = useMemo(() => categories.slice(4, 10), [categories]);

  const newArrivals = useMemo(
    () => products.filter((p) => p.newArrival).slice(0, 4),
    [products]
  );

  const bestSellers = useMemo(
    () => [...products].sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0)).slice(0, 4),
    [products]
  );

  const weddingProducts = useMemo(
    () =>
      products
        .filter((p) =>
          p.occasion.toLowerCase().includes('wedding') ||
          p.occasion.toLowerCase().includes('bridal') ||
          p.categoryId.includes('wedding') ||
          p.categoryId.includes('bridal')
        )
        .slice(0, 3),
    [products]
  );

  const craftChapters = [
    {
      num: '01.',
      title: 'Handloom Weaving',
      detail: 'Warp threads are carefully drawn and interlocked on traditional wooden pit looms in Gadwal.',
    },
    {
      num: '02.',
      title: 'Own Loom Production',
      detail: 'Every batch is designed and woven inside our own manufacturing cluster — no middlemen.',
    },
    {
      num: '03.',
      title: 'Zari Border Work',
      detail: 'Fine antique-gold zari yarns frame classic temple and floral motifs across each selvedge.',
    },
    {
      num: '04.',
      title: 'Pallu Designing',
      detail: 'Rich geometric and botanical pallus are finished neatly with traditional hand-knotted tassels.',
    },
  ];

  const galleryTiles = [
    { image: ASSETS.maroonGold, label: 'Maroon Temple Zari', link: '/shop?category=gadwal-pattu-sarees' },
    { image: ASSETS.peacockEmerald, label: 'Contrast Border Edit', link: '/shop?category=contrast-border-sarees' },
    { image: ASSETS.ivoryBridal, label: 'Bridal Muhurtham', link: '/shop?category=bridal-collection' },
    { image: ASSETS.royalNavy, label: 'Evening Copper Zari', link: '/shop?category=pure-silk-sarees' },
  ];

  return (
    <div className="bg-[#FAF6F0]">
      {/* 1. Main Hero Banner */}
      <section className="relative w-full min-h-[540px] lg:min-h-[640px] flex items-center bg-[#2A1810] overflow-hidden">
        <SmartImg
          src={heroBanner.imageUrl}
          alt={heroBanner.title}
          fallbackLabel="Ushodaya Handlooms"
          className="absolute inset-0 w-full h-full object-cover object-top"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#2A1810]/90 via-[#2A1810]/55 to-transparent"
          aria-hidden="true"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 w-full">
          <div className="max-w-xl">
            <p className="text-xs uppercase tracking-[0.2em] text-[#DFC394] mb-4">
              {settings.tagline}
            </p>
            <h1 className="font-serif text-5xl sm:text-6xl lg:text-[64px] font-medium text-[#FAF6F0] leading-[1.06] mb-5">
              {heroBanner.title}
            </h1>
            <p className="text-base sm:text-lg text-[#E8DDD0] leading-relaxed mb-8 max-w-md">
              {heroBanner.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => navigate(heroBanner.ctaLink || '/shop')}
                className="px-8 py-3.5 bg-[#B88A44] hover:bg-[#9E7535] text-[#2A1810] text-xs font-semibold uppercase tracking-[0.14em] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                {heroBanner.ctaText || 'Shop Now'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigate('/wholesale')}
                className="px-6 py-3.5 border border-[#DFC394]/70 text-[#FAF6F0] hover:bg-[#FAF6F0]/10 text-xs font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer"
              >
                Wholesale Enquiry
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Subtle Trust Ribbon */}
      <section className="border-b border-[#E8DDD0] bg-[#F3ECE1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
          <div>
            <p className="font-serif text-lg text-[#2A1810]">Own Manufacturing</p>
            <p className="text-xs text-[#6E5A4F]">Direct from our Gadwal looms</p>
          </div>
          <div>
            <p className="font-serif text-lg text-[#2A1810]">Retail & Wholesale</p>
            <p className="text-xs text-[#6E5A4F]">Individual drapes & boutique lots</p>
          </div>
          <div>
            <p className="font-serif text-lg text-[#2A1810]">Free Shipping</p>
            <p className="text-xs text-[#6E5A4F]">Orders above ₹{settings.freeShippingThreshold}</p>
          </div>
          <div>
            <p className="font-serif text-lg text-[#2A1810]">Easy Returns</p>
            <p className="text-xs text-[#6E5A4F]">Transparent inspection policy</p>
          </div>
        </div>
      </section>

      {/* 2. Shop By Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#8E6526] mb-2">
              Curated Loom Edits
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#2A1810]">Shop By Category</h2>
          </div>
          <button
            onClick={() => navigate('/shop')}
            className="text-xs uppercase tracking-[0.12em] text-[#2A1810] border-b border-[#B88A44] pb-1 hover:text-[#8E6526] self-start cursor-pointer"
          >
            View All Sarees
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredCategories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => navigate(`/shop?category=${encodeURIComponent(cat.slug)}`)}
              className="group text-left cursor-pointer flex flex-col"
            >
              <div className="aspect-[3/4] w-full bg-[#F3ECE1] overflow-hidden mb-3 border border-[#E8DDD0]">
                <SmartImg
                  src={cat.imageUrl}
                  alt={cat.name}
                  fallbackLabel={cat.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </div>
              <h3 className="font-serif text-2xl text-[#2A1810] group-hover:text-[#8E6526] transition-colors">
                {cat.name}
              </h3>
              <p className="text-xs text-[#6E5A4F] mt-1 line-clamp-2">{cat.description}</p>
            </button>
          ))}
        </div>

        {secondaryCategories.length > 0 && (
          <div className="mt-10 pt-6 border-t border-[#E8DDD0] flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-[#3E2418]">
            <span className="text-xs uppercase tracking-[0.14em] text-[#6E5A4F]">More weaves:</span>
            {secondaryCategories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => navigate(`/shop?category=${encodeURIComponent(cat.slug)}`)}
                className="hover:text-[#8E6526] underline-offset-4 hover:underline cursor-pointer"
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 3. New Arrivals */}
      <section className="bg-white border-y border-[#E8DDD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#8E6526] mb-2">
                Fresh Off The Loom
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#2A1810]">New Arrivals</h2>
            </div>
            <button
              onClick={() => navigate('/shop?filter=new')}
              className="text-xs uppercase tracking-[0.12em] text-[#2A1810] border-b border-[#B88A44] pb-1 hover:text-[#8E6526] self-start cursor-pointer"
            >
              Browse New Arrivals
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Best Sellers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#8E6526] mb-2">
              Most Chosen Drapes
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#2A1810]">Best Sellers</h2>
          </div>
          <button
            onClick={() => navigate('/shop?sort=best')}
            className="text-xs uppercase tracking-[0.12em] text-[#2A1810] border-b border-[#B88A44] pb-1 hover:text-[#8E6526] self-start cursor-pointer"
          >
            View All Best Sellers
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 5. Our Manufacturing Story */}
      <section className="bg-[#F3ECE1] border-y border-[#E8DDD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-stretch">
          <div className="min-h-[340px] lg:min-h-[480px] overflow-hidden border border-[#E8DDD0]">
            <SmartImg
              src={ASSETS.loomCraft}
              alt="Master weaver working a wooden pit loom in Gadwal"
              fallbackLabel="Gadwal Pit Loom Weaving"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-xs uppercase tracking-[0.16em] text-[#8E6526] mb-2">
              Our Manufacturing Story
            </p>
            <h2 className="font-serif text-4xl text-[#2A1810] leading-tight mb-4">
              From Our Looms To Your Wardrobe
            </h2>
            <p className="text-sm sm:text-base text-[#3E2418] leading-relaxed mb-8">
              Ushodaya Handlooms produces sarees directly on traditional wooden pit looms. From warp preparation to zari borders and finished pallus, every piece passes through our own manufacturing floor before reaching your home.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {craftChapters.map((item) => (
                <div key={item.num} className="pt-3 border-t border-[#D6C6B2]">
                  <h3 className="font-serif text-xl text-[#2A1810] mb-1">
                    {item.num} {item.title}
                  </h3>
                  <p className="text-xs text-[#6E5A4F] leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Manufacturer Direct Dark Banner */}
      <section className="bg-[#2A1810] text-[#FAF6F0]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-[#DFC394] mb-3">
            Manufacturer Direct · Retail & Wholesale
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl text-[#FAF6F0] mb-4">
            {manufacturerBanner.title}
          </h2>
          <p className="text-base text-[#E8DDD0] max-w-xl mx-auto leading-relaxed mb-8">
            {manufacturerBanner.subtitle}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => navigate(manufacturerBanner.ctaLink || '/shop')}
              className="px-7 py-3 bg-[#B88A44] hover:bg-[#9E7535] text-[#2A1810] text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
            >
              Shop Retail Catalogue
            </button>
            <button
              onClick={() => navigate('/wholesale')}
              className="px-7 py-3 border border-[#DFC394]/60 text-[#FAF6F0] hover:bg-white/10 text-xs font-medium uppercase tracking-[0.14em] cursor-pointer"
            >
              Request Wholesale Pricing
            </button>
          </div>
        </div>
      </section>

      {/* 7. Wedding Collection */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-10">
          <div className="lg:col-span-5 relative min-h-[380px] overflow-hidden border border-[#E8DDD0]">
            <SmartImg
              src={weddingBanner.imageUrl}
              alt={weddingBanner.title}
              fallbackLabel="Wedding Collection"
              className="w-full h-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#2A1810]/85 via-[#2A1810]/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-8 text-[#FAF6F0]">
              <h2 className="font-serif text-4xl mb-2">{weddingBanner.title}</h2>
              <p className="text-sm text-[#E8DDD0] mb-5">{weddingBanner.subtitle}</p>
              <button
                onClick={() => navigate(weddingBanner.ctaLink || '/shop?category=wedding-sarees')}
                className="text-xs uppercase tracking-[0.14em] text-[#DFC394] border-b border-[#DFC394] pb-1 hover:text-white cursor-pointer"
              >
                {weddingBanner.ctaText || 'View Wedding Edit'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
            {weddingProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 8. Verified Customer Reviews */}
      <section className="bg-white border-y border-[#E8DDD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center max-w-xl mx-auto mb-10">
            <p className="text-xs uppercase tracking-[0.16em] text-[#8E6526] mb-2">
              Community Notes
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#2A1810]">Customer Reviews</h2>
          </div>

          {reviews.length === 0 ? (
            <div className="max-w-lg mx-auto border border-[#E8DDD0] bg-[#FAF6F0] p-8 text-center">
              <p className="font-serif text-2xl text-[#2A1810] mb-2">No reviews published yet</p>
              <p className="text-sm text-[#6E5A4F] leading-relaxed mb-5">
                We only publish authentic reviews submitted directly by signed-in shoppers on product pages. Explore a saree to share your experience.
              </p>
              <button
                onClick={() => navigate('/shop')}
                className="px-6 py-2.5 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider hover:bg-[#3E2418] cursor-pointer"
              >
                Browse Sarees
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.slice(0, 3).map((review) => (
                <article
                  key={review.id}
                  className="bg-[#FAF6F0] border border-[#E8DDD0] p-6 flex flex-col"
                >
                  <div className="flex items-center gap-0.5 text-[#B88A44] mb-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${i < review.rating ? 'fill-[#B88A44]' : 'text-[#D6C6B2]'}`}
                      />
                    ))}
                  </div>
                  <h3 className="font-serif text-xl text-[#2A1810] mb-2">{review.title}</h3>
                  <p className="text-sm text-[#3E2418] leading-relaxed mb-4 flex-1">
                    {review.comment}
                  </p>
                  <div className="text-xs text-[#6E5A4F] pt-3 border-t border-[#E8DDD0]">
                    <span className="font-medium text-[#2A1810]">{review.customerName}</span> ·{' '}
                    <span>{review.productName}</span> · <span>{formatDate(review.createdAt)}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 9. Lookbook Gallery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#8E6526] mb-1">
              From Our Lookbook
            </p>
            <h2 className="font-serif text-3xl text-[#2A1810]">Weaves In Focus</h2>
          </div>
          <span className="text-xs text-[#6E5A4F]">@ushodayahandlooms</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {galleryTiles.map((tile) => (
            <button
              key={tile.label}
              onClick={() => navigate(tile.link)}
              className="group relative aspect-square overflow-hidden border border-[#E8DDD0] cursor-pointer"
            >
              <SmartImg
                src={tile.image}
                alt={tile.label}
                fallbackLabel={tile.label}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-[#2A1810]/0 group-hover:bg-[#2A1810]/40 transition-colors flex items-end p-4">
                <span className="text-xs uppercase tracking-[0.14em] text-[#FAF6F0] opacity-0 group-hover:opacity-100 transition-opacity">
                  {tile.label}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
