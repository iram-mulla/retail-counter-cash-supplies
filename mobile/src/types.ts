export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  role: 'customer' | 'admin';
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
  imageUrl?: string;
  productCount?: number;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  category: Category | string;
  brand: string;
  sku: string;
  vendorReference?: string;
  description: string;
  shortDescription: string;
  images: string[];
  price: number | null;
  currency: string;
  packQuantity: string;
  minOrderQuantity: number;
  stockStatus: 'in_stock' | 'low_stock' | 'made_to_order' | 'out_of_stock' | 'unverified';
  specifications: Record<string, string>;
  isFeatured: boolean;
  disclaimer?: string;
}
