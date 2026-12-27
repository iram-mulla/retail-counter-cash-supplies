import mongoose, { Document, Model, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';
import { isValidGSTIN, isValidIndianPinCode, isValidPhone, MARKET_CONFIG } from '../config/market';

export interface IUser extends Document {
  name: string;
  email: string;
  emailVerified: boolean;
  password?: string;
  tokenVersion: number;
  role: 'customer' | 'admin';
  companyName?: string;
  phone?: string;
  country: string;
  state?: string;
  city?: string;
  postalCode?: string;
  businessAddress?: string;
  gstin?: string;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const UserSchema: Schema<IUser> = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false, // Do not return password by default
    },
    tokenVersion: {
      type: Number,
      default: 0,
      select: false,
    },
    role: {
      type: String,
      enum: ['customer', 'admin'],
      default: 'customer',
    },
    companyName: {
      type: String,
      trim: true,
      maxlength: [150, 'Company name cannot exceed 150 characters'],
    },
    phone: {
      type: String,
      trim: true,
      validate: { validator: (value: string) => !value || isValidPhone(value), message: 'Please provide a valid mobile number' },
    },
    country: {
      type: String,
      default: MARKET_CONFIG.countryName,
      trim: true,
    },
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
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
UserSchema.pre<IUser>('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  this.password = await hashPassword(this.password);
});

export const hashPassword = async (password: string): Promise<string> => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

// Compare password method
UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

UserSchema.index({ role: 1 });
UserSchema.index({ createdAt: -1 });

export const User: Model<IUser> = mongoose.model<IUser>('User', UserSchema);
