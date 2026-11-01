import mongoose, { Document, Model, Schema } from 'mongoose';

export type StockStatus = 'in_stock' | 'low_stock' | 'made_to_order' | 'out_of_stock';
export type ProductStatus = 'active' | 'draft' | 'archived';

export interface IProduct extends Document {
  name: string;
  slug: string;
  category: mongoose.Types.ObjectId;
  brand: string;
  sku: string;
  description: string;
  shortDescription: string;
  images: string[];
  price: number;
  currency: string;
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
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price must be non-negative'],
    },
    currency: {
      type: String,
      default: 'USD',
      uppercase: true,
      trim: true,
    },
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
      enum: ['in_stock', 'low_stock', 'made_to_order', 'out_of_stock'],
      default: 'in_stock',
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
      default: 'Demonstration Data: Illustrative B2B wholesale pricing. Currency compatibility and features subject to verification.',
    },
  },
  {
    timestamps: true,
  }
);

// Compound text index for powerful multi-field search
ProductSchema.index({ name: 'text', description: 'text', brand: 'text', sku: 'text' });

export const Product: Model<IProduct> = mongoose.model<IProduct>('Product', ProductSchema);
