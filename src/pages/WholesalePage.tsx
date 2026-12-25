import React, { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { CheckCircle2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useStore } from '../context/StoreContext';
import { ASSETS } from '../lib/seedData';
import { SmartImg } from '../components/SmartImg';

export const WholesalePage: React.FC = () => {
  const { user, settings, showToast } = useStore();
  const [form, setForm] = useState({
    customerName: user?.displayName || '',
    businessName: '',
    mobile: '',
    email: user?.email || '',
    city: '',
    state: 'Telangana',
    sareeType: 'Gadwal Pattu Sarees',
    quantityRequired: 25,
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    if (form.mobile.trim().length < 8) {
      showToast('Please enter a valid mobile number.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'wholesaleEnquiries'), {
        customerName: form.customerName.trim().slice(0, 120),
        businessName: form.businessName.trim().slice(0, 160),
        mobile: form.mobile.trim().slice(0, 20),
        email: form.email.trim().toLowerCase().slice(0, 160),
        city: form.city.trim().slice(0, 80),
        state: form.state.trim().slice(0, 80),
        sareeType: form.sareeType.trim().slice(0, 120),
        quantityRequired: Math.max(1, Number(form.quantityRequired) || 1),
        message: form.message.trim().slice(0, 1200),
        status: 'New',
        adminNotes: '',
        submittedBy: user?.uid || 'guest',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSubmitted(true);
      showToast('Wholesale enquiry submitted successfully.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'wholesaleEnquiries');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FAF6F0]">
      <section className="relative bg-[#2A1810] text-[#FAF6F0] overflow-hidden">
        <SmartImg
          src={ASSETS.loomCraft}
          alt="Ushodaya Handlooms wholesale weaving production"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <p className="text-xs uppercase tracking-[0.2em] text-[#DFC394] mb-3">
            Manufacturer Direct B2B
          </p>
          <h1 className="font-serif text-4xl sm:text-6xl mb-4 max-w-2xl">
            Wholesale & Boutique Loom Partnerships
          </h1>
          <p className="text-base text-[#E8DDD0] max-w-xl leading-relaxed">
            Partner directly with Ushodaya Handlooms for bulk Gadwal Pattu lots, bridal trousseau curation, and seasonal showroom stocking at manufacturer pricing.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <h2 className="font-serif text-3xl text-[#2A1810]">Why Partner Directly With Our Looms</h2>
          <div className="space-y-5 text-sm text-[#3E2418] leading-relaxed">
            <div className="border-t border-[#E8DDD0] pt-4">
              <h3 className="font-serif text-xl text-[#2A1810] mb-1">01. Direct Loom Pricing</h3>
              <p className="text-[#6E5A4F]">Transparent wholesale quotes straight from our weaving floor with no broker markups.</p>
            </div>
            <div className="border-t border-[#E8DDD0] pt-4">
              <h3 className="font-serif text-xl text-[#2A1810] mb-1">02. Custom Colour Lots</h3>
              <p className="text-[#6E5A4F]">Request specific contrast borders, bridal shades, or zari patterns for bulk orders.</p>
            </div>
            <div className="border-t border-[#E8DDD0] pt-4">
              <h3 className="font-serif text-xl text-[#2A1810] mb-1">03. Pan-India Insured Dispatch</h3>
              <p className="text-[#6E5A4F]">Carefully packed bales dispatched directly from {settings.loomAddress}.</p>
            </div>
          </div>
          <div className="bg-[#F3ECE1] border border-[#E8DDD0] p-5 text-sm">
            <p className="font-medium text-[#2A1810] mb-1">Direct Wholesale Desk</p>
            <p className="text-[#6E5A4F] tabular-nums">{settings.supportPhone}</p>
            <p className="text-[#6E5A4F]">{settings.supportEmail}</p>
          </div>
        </div>

        <div className="lg:col-span-7">
          {submitted ? (
            <div className="bg-white border border-[#E8DDD0] p-10 text-center">
              <CheckCircle2 className="w-12 h-12 text-[#8E6526] mx-auto mb-4" strokeWidth={1.4} />
              <h3 className="font-serif text-3xl text-[#2A1810] mb-2">Enquiry Received</h3>
              <p className="text-sm text-[#6E5A4F] max-w-md mx-auto mb-6">
                Our wholesale team has saved your requirement for {form.quantityRequired} sarees. We will reach out shortly with loom availability and pricing.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="px-6 py-2.5 border border-[#2A1810] text-xs uppercase tracking-wider text-[#2A1810] cursor-pointer"
              >
                Submit Another Enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-white border border-[#E8DDD0] p-6 sm:p-8 space-y-4">
              <h2 className="font-serif text-3xl text-[#2A1810] mb-2">Wholesale Enquiry Form</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                    Customer Name *
                  </label>
                  <input
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm focus:outline-none focus:border-[#B88A44]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                    Business / Boutique Name *
                  </label>
                  <input
                    required
                    value={form.businessName}
                    onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                    className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm focus:outline-none focus:border-[#B88A44]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                    Mobile Number *
                  </label>
                  <input
                    required
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#B88A44]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                    Email Address *
                  </label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm focus:outline-none focus:border-[#B88A44]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                    City *
                  </label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm focus:outline-none focus:border-[#B88A44]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                    State *
                  </label>
                  <input
                    required
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm focus:outline-none focus:border-[#B88A44]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                    Required Saree Type *
                  </label>
                  <select
                    value={form.sareeType}
                    onChange={(e) => setForm({ ...form, sareeType: e.target.value })}
                    className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#B88A44]"
                  >
                    <option>Gadwal Pattu Sarees</option>
                    <option>Pure Silk Sarees</option>
                    <option>Traditional Pattu Sarees</option>
                    <option>Wedding & Bridal Collection</option>
                    <option>Contrast Border Sarees</option>
                    <option>Handloom Cotton-Silk Sarees</option>
                    <option>Mixed Showroom Assortment</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                    Quantity Required (pcs) *
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    max={100000}
                    value={form.quantityRequired}
                    onChange={(e) => setForm({ ...form, quantityRequired: Number(e.target.value) })}
                    className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#B88A44]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">
                  Message & Requirements
                </label>
                <textarea
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Share preferred colours, border styles, or delivery timeline..."
                  className="w-full border border-[#E8DDD0] px-3 py-2.5 text-sm focus:outline-none focus:border-[#B88A44]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-[#2A1810] hover:bg-[#3E2418] text-[#FAF6F0] text-xs font-medium uppercase tracking-[0.14em] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Submitting Enquiry...' : 'Submit Wholesale Enquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
