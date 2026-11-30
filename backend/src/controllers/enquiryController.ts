import { Request, Response, NextFunction } from 'express';
import { Enquiry } from '../models/Enquiry';
import { Product } from '../models/Product';
import mongoose from 'mongoose';

export const createEnquiry = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const {
      customerName,
      businessName,
      email,
      phone,
      productId,
      requiredQuantity,
      message,
      country,
      state,
      city,
      postalCode,
      businessAddress,
      gstin,
    } = req.body;

    let resolvedProductName = '';

    if (productId) {
      const product = await Product.findById(productId);
      if (!product) {
        res.status(404).json({ success: false, message: 'Selected product was not found.' });
        return;
      }
      resolvedProductName = product.name;
    }

    const enquiry = await Enquiry.create({
      customerName,
      businessName,
      email: email.toLowerCase(),
      phone,
      country,
      state,
      city,
      postalCode,
      businessAddress,
      gstin,
      userId: req.user?.userId,
      productId: productId || undefined,
      productName: resolvedProductName,
      requiredQuantity,
      message,
      status: 'pending',
      history: [{ status: 'pending', notes: 'Enquiry submitted', changedBy: req.user?.userId }],
    });

    res.status(201).json({
      success: true,
      message: 'Your product enquiry has been received. Our B2B commercial desk will contact you within 1 business day.',
      enquiry: {
        id: enquiry._id,
        customerName: enquiry.customerName,
        businessName: enquiry.businessName,
        productName: enquiry.productName,
        requiredQuantity: enquiry.requiredQuantity,
        status: enquiry.status,
        createdAt: enquiry.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

function sanitizeCustomerEnquiry(enquiry: any) {
  const plain = typeof enquiry.toObject === 'function' ? enquiry.toObject() : enquiry;
  const { adminNotes: _omitAdminNotes, history, ...rest } = plain;
  return {
    ...rest,
    history: Array.isArray(history)
      ? history.map((entry: any) => ({
          status: entry.status,
          changedAt: entry.changedAt,
        }))
      : [],
  };
}

export const getMyEnquiries = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
      return;
    }

    const { page = '1', limit = '20' } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit as string, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const filter = { userId: req.user.userId };
    const [enquiries, total] = await Promise.all([
      Enquiry.find(filter).select('-adminNotes').sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Enquiry.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      enquiries: enquiries.map(sanitizeCustomerEnquiry),
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      limit: limitNum,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyEnquiryById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
      return;
    }

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(404).json({ success: false, message: 'Enquiry not found.' });
      return;
    }

    const enquiry = await Enquiry.findById(id)
      .select('-adminNotes')
      .populate('productId', 'name slug sku price pricePaise priceAvailable currency images');

    if (!enquiry) {
      res.status(404).json({ success: false, message: 'Enquiry not found.' });
      return;
    }

    if (!enquiry.userId || enquiry.userId.toString() !== req.user.userId) {
      res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to view this enquiry.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      enquiry: sanitizeCustomerEnquiry(enquiry),
    });
  } catch (error) {
    next(error);
  }
};

export const getEnquiries = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { status, page = '1', limit = '15', search } = req.query;

    const query: Record<string, any> = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    if (search && (search as string).trim() !== '') {
      const term = (search as string).trim();
      query.$or = [
        { customerName: { $regex: term, $options: 'i' } },
        { businessName: { $regex: term, $options: 'i' } },
        { email: { $regex: term, $options: 'i' } },
        { productName: { $regex: term, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string, 10) || 15));
    const skip = (pageNum - 1) * limitNum;

    const [enquiries, total] = await Promise.all([
      Enquiry.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Enquiry.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limitNum);

    res.status(200).json({
      success: true,
      enquiries,
      total,
      page: pageNum,
      totalPages,
      limit: limitNum,
    });
  } catch (error) {
    next(error);
  }
};

export const getEnquiryById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const enquiry = await Enquiry.findById(id).populate('productId', 'name sku price images');

    if (!enquiry) {
      res.status(404).json({
        success: false,
        message: 'Enquiry not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      enquiry,
    });
  } catch (error) {
    next(error);
  }
};

export const updateEnquiryStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;

    const enquiry = await Enquiry.findById(id);
    if (!enquiry) {
      res.status(404).json({
        success: false,
        message: 'Enquiry not found.',
      });
      return;
    }

    enquiry.status = status;
    enquiry.history.push({
      status,
      notes: adminNotes ?? '',
      changedAt: new Date(),
      changedBy: req.user ? new mongoose.Types.ObjectId(req.user.userId) : undefined,
    });
    if (adminNotes !== undefined) {
      enquiry.adminNotes = adminNotes;
    }

    await enquiry.save();

    res.status(200).json({
      success: true,
      message: 'Enquiry status updated successfully.',
      enquiry,
    });
  } catch (error) {
    next(error);
  }
};
