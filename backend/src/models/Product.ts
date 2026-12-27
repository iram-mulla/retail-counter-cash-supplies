import mongoose, { Document, Model, Schema } from 'mongoose';

export type StockStatus = 'in_stock' | 'low_stock' | 'made_to_order' | 'out_of_stock' | 'unverified';
export type ProductStatus = 'active' | 'draft' | 'archived';
export type ProductDataOrigin = 'demo' | 'vendor' | 'unverified';

export interface IProduct extends Document {
  name: string;
  slug: string;
  category: mongoose.Types.ObjectId;
  brand: string;
  sku: string;
  vendorReference?: string;
  dataOrigin: ProductDataOrigin;
  description: string;
  shortDescription: string;
  images: string[];
  pricePaise?: number | null;
  price: number | null;
  priceAvailable: boolean;
  currency: string;
  legacyPrice?: number;
  legacyCurrency?: string;
  packQuantity: string;
  minOrderQuantity: number;
  stockStatus: StockStatus;
  specifications: Record<string, string>;
  isFeatured: boolean;
  status: ProductStatus;
  disclaimer?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema: Schema<IProduct> = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [200, 'Product name cannot exceed 200 characters'],
      index: true,
    },
    slug: {
      type: String,
      required: [true, 'Product slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
      index: true,
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
      index: true,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    vendorReference: {
      type: String,
      trim: true,
      maxlength: [120, 'Vendor reference cannot exceed 120 characters'],
      select: false,
    },
    dataOrigin: {
      type: String,
      enum: ['demo', 'vendor', 'unverified'],
      default: 'unverified',
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
    },
    shortDescription: {
      type: String,
      required: [true, 'Short description is required'],
      maxlength: [300, 'Short description cannot exceed 300 characters'],
    },
    images: {
      type: [String],
      default: [],
    },
    pricePaise: {
      type: Number,
      min: [0, 'Price must be non-negative'],
      validate: { validator: (value: number | null) => value === null || Number.isInteger(value), message: 'Price must be stored as whole paise' },
    },
    priceAvailable: {
      type: Boolean,
      default: true,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
      enum: ['INR'],
    },
    legacyPrice: { type: Number, select: false },
    legacyCurrency: { type: String, select: false },
    packQuantity: {
      type: String,
      required: [true, 'Pack quantity is required'],
      trim: true,
    },
    minOrderQuantity: {
      type: Number,
      default: 1,
      min: [1, 'Minimum order quantity must be at least 1'],
    },
    stockStatus: {
      type: String,
      enum: ['in_stock', 'low_stock', 'made_to_order', 'out_of_stock', 'unverified'],
      default: 'unverified',
      index: true,
    },
    specifications: {
      type: Map,
      of: String,
      default: {},
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'draft', 'archived'],
      default: 'active',
      index: true,
    },
    disclaimer: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

ProductSchema.virtual('price').get(function (this: IProduct) {
  return this.priceAvailable && this.pricePaise !== null && this.pricePaise !== undefined
    ? this.pricePaise / 100
    : null;
});

// Compound text index for powerful multi-field search
ProductSchema.index({ name: 'text', description: 'text', brand: 'text', sku: 'text' });

// Query-supporting compound indexes for catalogue filters and admin dashboard.
ProductSchema.index({ status: 1, createdAt: -1 });
ProductSchema.index({ category: 1, status: 1 });
ProductSchema.index({ status: 1, priceAvailable: 1, pricePaise: 1 });

export const Product: Model<IProduct> = mongoose.model<IProduct>('Product', ProductSchema);
