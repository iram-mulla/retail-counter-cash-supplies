import { Request, Response, NextFunction } from 'express';
import { Product } from '../models/Product';
import { Category } from '../models/Category';
import { Enquiry } from '../models/Enquiry';

export const getDashboardStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const [totalProducts, totalCategories, totalEnquiries, pendingEnquiries, stockBreakdown, recentEnquiries] =
      await Promise.all([
        Product.countDocuments(),
        Category.countDocuments(),
        Enquiry.countDocuments(),
        Enquiry.countDocuments({ status: 'pending' }),
        Product.aggregate([{ $group: { _id: '$stockStatus', count: { $sum: 1 } } }]),
        Enquiry.find().sort({ createdAt: -1 }).limit(5),
      ]);

    const stockMap: Record<string, number> = {
      in_stock: 0,
      low_stock: 0,
      made_to_order: 0,
      out_of_stock: 0,
      unverified: 0,
    };
    stockBreakdown.forEach((item) => {
      stockMap[item._id] = item.count;
    });

    res.status(200).json({
      success: true,
      stats: {
        totalProducts,
        totalCategories,
        totalEnquiries,
        pendingEnquiries,
        stockStatus: stockMap,
        recentEnquiries,
      },
    });
  } catch (error) {
    next(error);
  }
};
