import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type EmailActionPurpose = 'verify_email' | 'password_reset';

export interface IEmailActionToken extends Document {
  userId: Types.ObjectId;
  purpose: EmailActionPurpose;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
}

const EmailActionTokenSchema = new Schema<IEmailActionToken>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ['verify_email', 'password_reset'],
      required: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    expiresAt: {
      type: Date,
      required: true,
      expires: 0,
    },
    usedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

EmailActionTokenSchema.index({ userId: 1, purpose: 1, usedAt: 1 });

export const EmailActionToken: Model<IEmailActionToken> =
  mongoose.models.EmailActionToken ||
  mongoose.model<IEmailActionToken>('EmailActionToken', EmailActionTokenSchema);