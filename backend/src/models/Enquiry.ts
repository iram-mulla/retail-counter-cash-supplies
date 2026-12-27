import mongoose, { Document, Model, Schema } from 'mongoose';
import { isValidGSTIN, isValidIndianPinCode, isValidPhone, MARKET_CONFIG } from '../config/market';

export type EnquiryStatus = 'pending' | 'reviewed' | 'quoted' | 'resolved' | 'cancelled';

export interface IEnquiry extends Document {
  customerName: string;
  businessName: string;
  email: string;
  phone: string;
  productId?: mongoose.Types.ObjectId;
  productName?: string;
  requiredQuantity: number;
  message: string;
  status: EnquiryStatus;
  adminNotes?: string;
  userId?: mongoose.Types.ObjectId;
  country: string;
  state?: string;
  city?: string;
  postalCode?: string;
  businessAddress?: string;
  gstin?: string;
  history: Array<{ status: EnquiryStatus; notes?: string; changedAt: Date; changedBy?: mongoose.Types.ObjectId }>;
  createdAt: Date;
  updatedAt: Date;
}

const EnquirySchema: Schema<IEnquiry> = new Schema(
  {
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      maxlength: [100, 'Customer name cannot exceed 100 characters'],
    },
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
      maxlength: [150, 'Business name cannot exceed 150 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      validate: { validator: isValidPhone, message: 'Please provide a valid mobile number' },
    },
    country: { type: String, default: MARKET_CONFIG.countryName, trim: true },
    state: { type: String, trim: true },
    city: { type: String, trim: true, maxlength: 100 },
    postalCode: {
      type: String,
      trim: true,
      validate: { validator: (value: string) => !value || isValidIndianPinCode(value), message: 'Please provide a valid six-digit Indian PIN code' },
    },
    businessAddress: { type: String, trim: true, maxlength: 500 },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      validate: { validator: (value: string) => !value || isValidGSTIN(value), message: 'Please provide a valid GSTIN format' },
    },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: false,
    },
    productName: {
      type: String,
      trim: true,
      default: '',
    },
    requiredQuantity: {
      type: Number,
      required: [true, 'Required quantity is required'],
      min: [1, 'Required quantity must be at least 1'],
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    status: {
      type: String,
      enum: ['pending', 'reviewed', 'quoted', 'resolved', 'cancelled'],
      default: 'pending',
      index: true,
    },
    adminNotes: {
      type: String,
      default: '',
    },
    history: {
      type: [
        {
          status: { type: String, enum: ['pending', 'reviewed', 'quoted', 'resolved', 'cancelled'], required: true },
          notes: { type: String, default: '' },
          changedAt: { type: Date, default: Date.now },
          changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

EnquirySchema.index({ userId: 1, createdAt: -1 });
EnquirySchema.index({ status: 1, createdAt: -1 });

export const Enquiry: Model<IEnquiry> = mongoose.model<IEnquiry>('Enquiry', EnquirySchema);
