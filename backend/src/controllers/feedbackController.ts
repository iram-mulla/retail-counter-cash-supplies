import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Feedback } from '../models/Feedback';
import { getEnumQueryParam, getPositiveIntQueryParam, sendQueryValidationError } from '../utils/queryParams';

function sanitizeFeedback(doc: any) {
  return {
    _id: doc._id,
    name: doc.name,
    email: doc.email || '',
    phone: doc.phone || '',
    companyName: doc.companyName || '',
    rating: typeof doc.rating === 'number' ? doc.rating : null,
    message: doc.message,
    page: doc.page || '',
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    reviewedAt: doc.reviewedAt || null,
    resolvedAt: doc.resolvedAt || null,
  };
}

export const createFeedback = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const feedback = await Feedback.create({
      name: req.body.name,
      email: req.body.email || undefined,
      phone: req.body.phone || undefined,
      companyName: req.body.companyName || undefined,
      rating: req.body.rating,
      message: req.body.message,
      page: req.body.page || undefined,
      status: 'new',
    });

    res.status(201).json({
      success: true,
      message: 'Thank you. Your feedback has been recorded.',
      feedback: {
        id: feedback._id,
        status: feedback.status,
        createdAt: feedback.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getFeedback = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const pageParam = getPositiveIntQueryParam(req.query.page, 'page', 1, 1000);
    if (!pageParam.ok) {
      sendQueryValidationError(res, pageParam.message);
      return;
    }
    const limitParam = getPositiveIntQueryParam(req.query.limit, 'limit', 20, 100);
    if (!limitParam.ok) {
      sendQueryValidationError(res, limitParam.message);
      return;
    }
    const statusParam = getEnumQueryParam(
      req.query.status,
      'status',
      ['all', 'new', 'reviewed', 'resolved'],
      'all'
    );
    if (!statusParam.ok) {
      sendQueryValidationError(res, statusParam.message);
      return;
    }
    const page = pageParam.value;
    const limit = limitParam.value;
    const filter: Record<string, unknown> = {};
    if (statusParam.value && statusParam.value !== 'all') filter.status = statusParam.value;

    const [feedback, total] = await Promise.all([
      Feedback.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Feedback.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      feedback: feedback.map(sanitizeFeedback),
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit,
    });
  } catch (error) {
    next(error);
  }
};

export const updateFeedbackStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid feedback id.' });
      return;
    }

    const status = req.body.status as 'new' | 'reviewed' | 'resolved';
    const existing = await Feedback.findById(id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Feedback not found.' });
      return;
    }

    existing.status = status;
    if (status === 'reviewed' && !existing.reviewedAt) existing.reviewedAt = new Date();
    if (status === 'resolved') {
      if (!existing.reviewedAt) existing.reviewedAt = new Date();
      if (!existing.resolvedAt) existing.resolvedAt = new Date();
    }
    if (status === 'new') {
      // allow reopening but keep timestamps as audit history? safest to clear resolution marker only when explicitly reopened
      existing.resolvedAt = undefined;
    }

    await existing.save();

    res.status(200).json({ success: true, feedback: sanitizeFeedback(existing) });
  } catch (error) {
    next(error);
  }
};
