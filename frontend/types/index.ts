export type StockStatus = 'in_stock' | 'low_stock' | 'made_to_order' | 'out_of_stock' | 'unverified';
export type ProductStatus = 'active' | 'draft' | 'archived';
export type ProductDataOrigin = 'demo' | 'vendor' | 'unverified';
export type EnquiryStatus = 'pending' | 'reviewed' | 'quoted' | 'resolved' | 'cancelled';
export type UserRole = 'customer' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  companyName?: string;
  phone?: string;
  country?: string;
  state?: string;
  city?: string;
  postalCode?: string;
  businessAddress?: string;
  gstin?: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  imageUrl?: string;
  displayOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  category: Category | string;
  brand: string;
  sku: string;
  dataOrigin: ProductDataOrigin;
  description: string;
  shortDescription: string;
  images: string[];
  price: number | null;
  pricePaise?: number | null;
  priceAvailable?: boolean;
  currency: string;
  packQuantity: string;
  minOrderQuantity: number;
  stockStatus: StockStatus;
  specifications: Record<string, string>;
  isFeatured: boolean;
  status: ProductStatus;
  disclaimer?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Enquiry {
  _id: string;
  customerName: string;
  businessName: string;
  email: string;
  phone: string;
  productId?: Product | string;
  productName: string;
  requiredQuantity: number;
  message: string;
  status: EnquiryStatus;
  adminNotes?: string;
  userId?: string;
  country?: string;
  state?: string;
  city?: string;
  postalCode?: string;
  businessAddress?: string;
  gstin?: string;
  history?: Array<{ status: EnquiryStatus; notes?: string; changedAt: string; changedBy?: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalProducts: number;
  totalCategories: number;
  totalEnquiries: number;
  pendingEnquiries: number;
  stockStatus: Record<StockStatus, number>;
  recentEnquiries: Enquiry[];
}
