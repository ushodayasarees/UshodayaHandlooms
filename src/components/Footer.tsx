import React, { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { db } from '../lib/firebase';
import { useStore } from '../context/StoreContext';

export const Footer: React.FC = () => {
  const { navigate, settings, showToast, isAdmin } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'newsletterSubscribers'), {
        email: cleaned,
        createdAt: serverTimestamp(),
      });
      setSubscribed(true);
      setEmail('');
      showToast('Subscribed to new loom arrival alerts.', 'success');
    } catch {
      showToast('Could not subscribe right now. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#2A1810] text-[#E8DDD0] no-print">
      {/* Newsletter Band */}
      <div className="border-b border-[#3E2418]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h3 className="font-serif text-3xl text-[#FAF6F0] mb-2">
              Notes From Our Weaving Floor
            </h3>
            <p className="text-sm text-[#DFC394]/80 leading-relaxed">
              Receive quiet notices when fresh Gadwal Pattu and bridal loom lots leave our workshop.
            </p>
          </div>
          {subscribed ? (
            <p className="text-sm text-[#DFC394]">
              Thank you — your email has been added to our dispatch list.
            </p>
          ) : (
            <form onSubmit={handleSubscribe} className="flex w-full max-w-md gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 bg-[#3E2418] border border-[#5A3A2B] px-4 py-3 text-sm text-[#FAF6F0] placeholder:text-[#C7B6A2] focus:outline-none focus:border-[#B88A44]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-3 bg-[#B88A44] hover:bg-[#9E7535] text-[#2A1810] text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {submitting ? 'Saving' : 'Subscribe'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div className="font-serif text-2xl tracking-[0.12em] text-[#FAF6F0] mb-2">
            USHODAYA HANDLOOMS
          </div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#DFC394] mb-4">
            {settings.tagline}
          </p>
          <p className="text-sm text-[#C7B6A2] leading-relaxed">
            {settings.secondaryTagline} Direct-from-manufacturer handloom sarees crafted for discerning retail customers and boutique wholesale partners across India.
          </p>
        </div>

        <div>
          <h4 className="font-sans text-xs uppercase tracking-[0.14em] text-[#DFC394] mb-4 font-medium">
            Collections
          </h4>
          <ul className="space-y-2.5 text-sm text-[#E8DDD0]/85">
            <li>
              <button onClick={() => navigate('/shop?category=gadwal-pattu-sarees')} className="hover:text-white cursor-pointer">
                Gadwal Pattu Sarees
              </button>
            </li>
            <li>
              <button onClick={() => navigate('/shop?category=pure-silk-sarees')} className="hover:text-white cursor-pointer">
                Pure Silk Sarees
              </button>
            </li>
            <li>
              <button onClick={() => navigate('/shop?category=wedding-sarees')} className="hover:text-white cursor-pointer">
                Wedding & Bridal Edit
              </button>
            </li>
            <li>
              <button onClick={() => navigate('/shop?category=contrast-border-sarees')} className="hover:text-white cursor-pointer">
                Contrast Border Sarees
              </button>
            </li>
            <li>
              <button onClick={() => navigate('/shop?category=cotton-sarees')} className="hover:text-white cursor-pointer">
                Handloom Cotton Sarees
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-sans text-xs uppercase tracking-[0.14em] text-[#DFC394] mb-4 font-medium">
            Customer Care
          </h4>
          <ul className="space-y-2.5 text-sm text-[#E8DDD0]/85">
            <li>
              <button onClick={() => navigate('/wholesale')} className="hover:text-white cursor-pointer">
                Wholesale Enquiries
              </button>
            </li>
            <li>
              <button onClick={() => navigate('/account')} className="hover:text-white cursor-pointer">
                My Orders & Tracking
              </button>
            </li>
            <li>
              <button onClick={() => navigate('/wishlist')} className="hover:text-white cursor-pointer">
                Saved Wishlist
              </button>
            </li>
            <li>
              <button onClick={() => navigate('/shop?filter=sale')} className="hover:text-white cursor-pointer">
                Seasonal Offers
              </button>
            </li>
            <li>
              <button onClick={() => navigate('/admin')} className="hover:text-white cursor-pointer">
                {isAdmin ? 'Admin Dashboard' : 'Admin Portal'}
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-sans text-xs uppercase tracking-[0.14em] text-[#DFC394] mb-4 font-medium">
            Loom & Contact
          </h4>
          <ul className="space-y-3 text-sm text-[#C7B6A2]">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#B88A44] shrink-0 mt-0.5" />
              <span>{settings.loomAddress}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#B88A44] shrink-0" />
              <span className="tabular-nums">{settings.supportPhone}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#B88A44] shrink-0" />
              <span>{settings.supportEmail}</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-[#3E2418]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#C7B6A2]/80">
          <p>© {new Date().getFullYear()} Ushodaya Handlooms. All rights reserved.</p>
          <p>Manufacturer Direct · Retail & Wholesale</p>
        </div>
      </div>
    </footer>
  );
};
