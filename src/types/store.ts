export type ProductStatus = 'draft' | 'published';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export type PaymentMethod = 'UPI' | 'Razorpay' | 'Card' | 'NetBanking' | 'COD';
export type PaymentStatus = 'Pending' | 'Verified' | 'Failed' | 'Refunded';
export type EnquiryStatus = 'New' | 'Contacted' | 'Quoted' | 'Closed';

export interface SavedAddress {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  label: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  wishlist: string[];
  addresses: SavedAddress[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  featured: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  categoryId: string;
  categoryName: string;
  sareeType: string;
  fabricDetails: string;
  silkType: string;
  handloomDetails: string;
  colour: string;
  borderDetails: string;
  zariDetails: string;
  palluDetails: string;
  blouseDetails: string;
  sareeLength: string;
  careInstructions: string;
  occasion: string;
  sellingPrice: number;
  offerPrice: number;
  discountPercent: number;
  stockQuantity: number;
  soldCount: number;
  images: string[];
  featured: boolean;
  newArrival: boolean;
  status: ProductStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InventoryRecord {
  productId: string;
  sku: string;
  productName: string;
  purchasePrice: number;
  stockQuantity: number;
  lowStockThreshold: number;
  loomBatch: string;
  notes: string;
  updatedAt?: unknown;
}

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  colour: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: SavedAddress;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  couponCode: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  status: OrderStatus;
  trackingNumber: string;
  courierName: string;
  cancellationReason: string;
  adminNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number;
  active: boolean;
  expiryDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  productName: string;
  userId: string;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
  isApproved: boolean;
  createdAt?: unknown;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  imageUrl: string;
  placement: 'hero' | 'manufacturer' | 'wedding';
  isActive: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface WholesaleEnquiry {
  id: string;
  customerName: string;
  businessName: string;
  mobile: string;
  email: string;
  city: string;
  state: string;
  sareeType: string;
  quantityRequired: number;
  message: string;
  status: EnquiryStatus;
  adminNotes: string;
  submittedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StoreSettings {
  brandName: string;
  tagline: string;
  secondaryTagline: string;
  announcementText: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  whatsappNumber: string;
  supportEmail: string;
  supportPhone: string;
  loomAddress: string;
  updatedAt?: unknown;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
