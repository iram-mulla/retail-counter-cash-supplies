import mongoose, { Document, Model, Schema } from 'mongoose';

export type FeedbackStatus = 'new' | 'reviewed' | 'resolved';

export interface IFeedback extends Document {
  name: string;
  email?: string;
  phone?: string;
  companyName?: string;
  rating?: number;
  message: string;
  page?: string;
  status: FeedbackStatus;
  reviewedAt?: Date;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const FeedbackSchema = new Schema<IFeedback>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, trim: true, maxlength: 20 },
    companyName: { type: String, trim: true, maxlength: 150 },
    rating: { type: Number, min: 1, max: 5 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    page: { type: String, trim: true, maxlength: 200 },
    status: { type: String, enum: ['new', 'reviewed', 'resolved'], default: 'new' },
    reviewedAt: { type: Date },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

FeedbackSchema.index({ createdAt: -1 });
FeedbackSchema.index({ status: 1, createdAt: -1 });

export const Feedback: Model<IFeedback> =
  mongoose.models.Feedback || mongoose.model<IFeedback>('Feedback', FeedbackSchema);
