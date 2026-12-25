import React from 'react';
import { Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export const WishlistPage: React.FC = () => {
  const { products, wishlistIds, navigate } = useStore();
  const saved = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="bg-[#FAF6F0] min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <p className="text-xs uppercase tracking-[0.16em] text-[#8E6526] mb-1">Saved Drapes</p>
          <h1 className="font-serif text-4xl text-[#2A1810]">Wishlist ({saved.length})</h1>
        </div>
        {saved.length === 0 ? (
          <div className="bg-white border border-[#E8DDD0] p-14 text-center">
            <Heart className="w-10 h-10 text-[#C7B6A2] mx-auto mb-4" strokeWidth={1.3} />
            <p className="font-serif text-3xl text-[#2A1810] mb-2">Your wishlist is empty</p>
            <p className="text-sm text-[#6E5A4F] mb-6">
              Tap the heart icon on any saree to save it for later comparison.
            </p>
            <button
              onClick={() => navigate('/shop')}
              className="px-6 py-3 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider cursor-pointer"
            >
              Explore Collection
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {saved.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
