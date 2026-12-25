import React, { useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Eye, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  db,
  formatINR,
  handleFirestoreError,
  OperationType,
  slugify,
  storage,
} from '../../lib/firebase';
import { ASSETS } from '../../lib/seedData';
import { Category, Product, ProductStatus } from '../../types/store';
import { SmartImg } from '../SmartImg';

interface ProductFormProps {
  categories: Category[];
  editingProduct: Product | null;
  initialPurchasePrice?: number;
  initialLoomBatch?: string;
  onSaved: () => Promise<void>;
  onCancel: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export const ProductForm: React.FC<ProductFormProps> = ({
  categories,
  editingProduct,
  initialPurchasePrice = 0,
  initialLoomBatch = '',
  onSaved,
  onCancel,
  showToast,
}) => {
  const [name, setName] = useState(editingProduct?.name || '');
  const [sku, setSku] = useState(editingProduct?.sku || `USH-${Date.now().toString().slice(-4)}`);
  const [description, setDescription] = useState(editingProduct?.description || '');
  const [categoryId, setCategoryId] = useState(
    editingProduct?.categoryId || categories[0]?.id || 'gadwal-pattu-sarees'
  );
  const [sareeType, setSareeType] = useState(editingProduct?.sareeType || 'Gadwal Pattu');
  const [fabricDetails, setFabricDetails] = useState(
    editingProduct?.fabricDetails || 'Traditional handloom weave'
  );
  const [silkType, setSilkType] = useState(editingProduct?.silkType || 'Traditional Silk Weave');
  const [handloomDetails, setHandloomDetails] = useState(
    editingProduct?.handloomDetails || 'Woven on wooden pit loom at our Gadwal cluster'
  );
  const [colour, setColour] = useState(editingProduct?.colour || 'Deep Maroon');
  const [borderDetails, setBorderDetails] = useState(
    editingProduct?.borderDetails || 'Antique gold zari woven border'
  );
  const [zariDetails, setZariDetails] = useState(
    editingProduct?.zariDetails || 'Woven gold-toned zari detailing'
  );
  const [palluDetails, setPalluDetails] = useState(
    editingProduct?.palluDetails || 'Rich traditional woven pallu with tassels'
  );
  const [blouseDetails, setBlouseDetails] = useState(
    editingProduct?.blouseDetails || 'Matching unstitched blouse piece (0.8 m approx.)'
  );
  const [sareeLength, setSareeLength] = useState(
    editingProduct?.sareeLength || '5.5 m saree + 0.8 m blouse piece'
  );
  const [careInstructions, setCareInstructions] = useState(
    editingProduct?.careInstructions || 'Dry clean only. Store folded in soft muslin cloth.'
  );
  const [occasion, setOccasion] = useState(editingProduct?.occasion || 'Wedding');

  const [purchasePrice, setPurchasePrice] = useState<number>(initialPurchasePrice);
  const [loomBatch, setLoomBatch] = useState(initialLoomBatch || 'GDW-2026');
  const [sellingPrice, setSellingPrice] = useState<number>(editingProduct?.sellingPrice || 15000);
  const [offerPrice, setOfferPrice] = useState<number>(editingProduct?.offerPrice || 0);
  const [stockQuantity, setStockQuantity] = useState<number>(editingProduct?.stockQuantity ?? 5);
  const [featured, setFeatured] = useState(editingProduct?.featured ?? false);
  const [newArrival, setNewArrival] = useState(editingProduct?.newArrival ?? true);
  const [images, setImages] = useState<string[]>(
    editingProduct?.images?.length ? editingProduct.images : [ASSETS.maroonGold]
  );
  const [newImageUrl, setNewImageUrl] = useState('');

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const computedDiscount =
    offerPrice > 0 && offerPrice < sellingPrice
      ? Math.round(((sellingPrice - offerPrice) / sellingPrice) * 100)
      : 0;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (images.length + files.length > 8) {
      showToast('Maximum 8 images allowed per saree.', 'error');
      return;
    }
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) {
          continue;
        }
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `products/${sku.trim() || 'saree'}/${Date.now()}_${safeName}`;
        const storageRef = ref(storage, path);
        await uploadBytes(storageRef, file);
        const downloadUrl = await getDownloadURL(storageRef);
        urls.push(downloadUrl);
      }
      if (urls.length > 0) {
        setImages((prev) => [...prev, ...urls].slice(0, 8));
        showToast(`Uploaded ${urls.length} image(s) to Firebase Storage`, 'success');
      }
    } catch {
      showToast(
        'Firebase Storage upload failed (check Storage rules/bucket). You can also add image URLs directly.',
        'error'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addImageUrl = () => {
    const clean = newImageUrl.trim();
    if (!clean) return;
    if (!clean.startsWith('https://') && !clean.startsWith('/src/assets/')) {
      showToast('Use an https:// URL or /src/assets/ path.', 'error');
      return;
    }
    if (images.length >= 8) {
      showToast('Maximum 8 images per product.', 'error');
      return;
    }
    setImages((prev) => [...prev, clean]);
    setNewImageUrl('');
  };

  const saveProduct = async (status: ProductStatus) => {
    const cleanName = name.trim();
    const cleanSku = sku.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60);
    if (cleanName.length < 2) {
      showToast('Product name is required.', 'error');
      return;
    }
    if (!cleanSku) {
      showToast('Valid alphanumeric SKU is required.', 'error');
      return;
    }
    if (description.trim().length < 5) {
      showToast('Please enter a product description.', 'error');
      return;
    }
    if (images.length === 0) {
      showToast('Add at least one product image.', 'error');
      return;
    }
    if (offerPrice > sellingPrice) {
      showToast('Offer price cannot exceed selling price.', 'error');
      return;
    }

    const cat = categories.find((c) => c.id === categoryId) || categories[0];
    const productId = editingProduct?.id || `${slugify(cleanName).slice(0, 60)}-${cleanSku.toLowerCase()}`;
    const slug = editingProduct?.slug || slugify(cleanName) || productId;

    setSaving(true);
    try {
      const existingSnap = await getDoc(doc(db, 'products', productId));
      const payload = {
        name: cleanName.slice(0, 140),
        slug: slug.slice(0, 140),
        sku: cleanSku,
        description: description.trim().slice(0, 2000),
        categoryId: cat?.id || 'gadwal-pattu-sarees',
        categoryName: (cat?.name || 'Gadwal Pattu Sarees').slice(0, 80),
        sareeType: sareeType.trim().slice(0, 80),
        fabricDetails: fabricDetails.trim().slice(0, 200),
        silkType: silkType.trim().slice(0, 120),
        handloomDetails: handloomDetails.trim().slice(0, 240),
        colour: colour.trim().slice(0, 60),
        borderDetails: borderDetails.trim().slice(0, 200),
        zariDetails: zariDetails.trim().slice(0, 200),
        palluDetails: palluDetails.trim().slice(0, 240),
        blouseDetails: blouseDetails.trim().slice(0, 200),
        sareeLength: sareeLength.trim().slice(0, 60),
        careInstructions: careInstructions.trim().slice(0, 300),
        occasion: occasion.trim().slice(0, 80),
        sellingPrice: Math.max(1, Number(sellingPrice)),
        offerPrice: Math.max(0, Number(offerPrice)),
        discountPercent: computedDiscount,
        stockQuantity: Math.max(0, Math.floor(Number(stockQuantity))),
        soldCount: editingProduct?.soldCount || 0,
        images: images.slice(0, 8),
        featured,
        newArrival,
        status,
        createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'products', productId), payload);

      // Admin-only commercial purchase cost record stored in isolated /inventory collection
      await setDoc(doc(db, 'inventory', productId), {
        productId,
        sku: cleanSku,
        productName: cleanName.slice(0, 140),
        purchasePrice: Math.max(0, Number(purchasePrice)),
        stockQuantity: Math.max(0, Math.floor(Number(stockQuantity))),
        lowStockThreshold: 5,
        loomBatch: loomBatch.trim().slice(0, 80) || 'GDW-2026',
        notes: status === 'draft' ? 'Saved as draft' : 'Published on storefront',
        updatedAt: serverTimestamp(),
      });

      showToast(
        status === 'published' ? `"${cleanName}" published live` : `"${cleanName}" saved as draft`,
        'success'
      );
      await onSaved();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DDD0] pb-4">
        <div>
          <h2 className="font-serif text-3xl text-[#2A1810]">
            {editingProduct ? `Edit Saree: ${editingProduct.name}` : 'Add New Handloom Saree'}
          </h2>
          <p className="text-xs text-[#6E5A4F]">
            Purchase cost is stored securely in admin-only inventory and never exposed on the storefront.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="px-4 py-2 border border-[#E8DDD0] bg-white text-xs uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" /> Preview
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-[#E8DDD0] bg-white text-xs uppercase tracking-wider cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>

      {/* Product Images */}
      <div className="bg-white border border-[#E8DDD0] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-2xl text-[#2A1810]">Product Photography ({images.length}/8)</h3>
          <label className="px-4 py-2 bg-[#2A1810] text-[#FAF6F0] text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            {uploading ? 'Uploading...' : 'Upload to Storage'}
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploading}
              onChange={(e) => void handleFileUpload(e)}
              className="hidden"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {images.map((url, idx) => (
            <div key={`${url}-${idx}`} className="relative aspect-[3/4] border border-[#E8DDD0] bg-[#F3ECE1] overflow-hidden">
              <SmartImg src={url} alt={`Product image ${idx + 1}`} />
              <button
                type="button"
                onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                className="absolute top-2 right-2 w-7 h-7 bg-[#2A1810]/85 text-white flex items-center justify-center cursor-pointer"
                aria-label="Remove image"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              {idx === 0 && (
                <span className="absolute bottom-2 left-2 bg-[#2A1810]/85 text-[#DFC394] text-[10px] px-2 py-0.5 uppercase tracking-wider">
                  Cover
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newImageUrl}
            onChange={(e) => setNewImageUrl(e.target.value)}
            placeholder="Or paste HTTPS image URL / /src/assets/images/..."
            className="flex-1 border border-[#E8DDD0] px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={addImageUrl}
            className="px-4 py-2 border border-[#2A1810] text-xs uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add URL
          </button>
        </div>
      </div>

      {/* Details Grid */}
      <div className="bg-white border border-[#E8DDD0] p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Product Name *</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">SKU *</label>
          <input value={sku} onChange={(e) => setSku(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm font-mono" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Description *</label>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Category *</label>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm bg-white">
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Saree Type</label>
          <input value={sareeType} onChange={(e) => setSareeType(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Fabric Details</label>
          <input value={fabricDetails} onChange={(e) => setFabricDetails(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Silk / Weave Type</label>
          <input value={silkType} onChange={(e) => setSilkType(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Handloom Details</label>
          <input value={handloomDetails} onChange={(e) => setHandloomDetails(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Colour</label>
          <input value={colour} onChange={(e) => setColour(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Border Details</label>
          <input value={borderDetails} onChange={(e) => setBorderDetails(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Zari Details</label>
          <input value={zariDetails} onChange={(e) => setZariDetails(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Pallu Details</label>
          <input value={palluDetails} onChange={(e) => setPalluDetails(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Blouse Details</label>
          <input value={blouseDetails} onChange={(e) => setBlouseDetails(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Saree Length</label>
          <input value={sareeLength} onChange={(e) => setSareeLength(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Occasion</label>
          <input value={occasion} onChange={(e) => setOccasion(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Care Instructions</label>
          <input value={careInstructions} onChange={(e) => setCareInstructions(e.target.value)} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm" />
        </div>
      </div>

      {/* Pricing & Inventory */}
      <div className="bg-white border border-[#E8DDD0] p-6 space-y-5">
        <h3 className="font-serif text-2xl text-[#2A1810]">Pricing, Inventory & Visibility</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#8E6526] mb-1">Purchase Price (Admin)</label>
            <input type="number" min={0} value={purchasePrice} onChange={(e) => setPurchasePrice(Number(e.target.value))} className="w-full border border-[#B88A44]/60 bg-[#FAF6F0] px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Selling Price (₹) *</label>
            <input type="number" min={1} value={sellingPrice} onChange={(e) => setSellingPrice(Number(e.target.value))} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Offer Price (₹)</label>
            <input type="number" min={0} value={offerPrice} onChange={(e) => setOfferPrice(Number(e.target.value))} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Discount</label>
            <div className="border border-[#E8DDD0] bg-[#F3ECE1] px-3 py-2 text-sm tabular-nums text-[#2A1810]">
              {computedDiscount}% off
            </div>
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#6E5A4F] mb-1">Stock Qty *</label>
            <input type="number" min={0} value={stockQuantity} onChange={(e) => setStockQuantity(Number(e.target.value))} className="w-full border border-[#E8DDD0] px-3 py-2 text-sm tabular-nums" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-2">
          <div>
            <label className="text-xs uppercase tracking-wider text-[#6E5A4F] mr-2">Loom Batch</label>
            <input value={loomBatch} onChange={(e) => setLoomBatch(e.target.value)} className="border border-[#E8DDD0] px-3 py-1.5 text-sm font-mono w-40" />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-[#2A1810] cursor-pointer">
            <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="accent-[#2A1810]" />
            Featured Saree
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-[#2A1810] cursor-pointer">
            <input type="checkbox" checked={newArrival} onChange={(e) => setNewArrival(e.target.checked)} className="accent-[#2A1810]" />
            New Arrival
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#E8DDD0]">
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveProduct('published')}
            className="px-7 py-3 bg-[#2A1810] hover:bg-[#3E2418] text-[#FAF6F0] text-xs font-medium uppercase tracking-wider disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Publish Product'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveProduct('draft')}
            className="px-6 py-3 border border-[#2A1810] text-[#2A1810] hover:bg-[#F3ECE1] text-xs font-medium uppercase tracking-wider disabled:opacity-50 cursor-pointer"
          >
            Save as Draft
          </button>
        </div>
      </div>

      {/* Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2A1810]/60">
          <div className="bg-[#FAF6F0] max-w-2xl w-full border border-[#E8DDD0] p-6 relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => setPreviewOpen(false)} className="absolute top-4 right-4 text-[#2A1810] cursor-pointer">
              <X className="w-5 h-5" />
            </button>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="aspect-[3/4] bg-[#F3ECE1]">
                <SmartImg src={images[0]} alt={name} />
              </div>
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-wider text-[#6E5A4F]">{sku}</p>
                <h3 className="font-serif text-3xl text-[#2A1810]">{name || 'Untitled Saree'}</h3>
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-xl font-semibold text-[#2A1810]">
                    {formatINR(offerPrice > 0 ? offerPrice : sellingPrice)}
                  </span>
                  {offerPrice > 0 && offerPrice < sellingPrice && (
                    <span className="text-sm text-[#6E5A4F] line-through">{formatINR(sellingPrice)}</span>
                  )}
                </div>
                <p className="text-sm text-[#3E2418] pt-2">{description}</p>
                <p className="text-xs text-[#6E5A4F] pt-2">
                  {colour} · {sareeType} · {sareeLength}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
