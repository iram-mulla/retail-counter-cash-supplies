import { Request, Response, NextFunction } from 'express';
import { Product } from '../models/Product';
import { Category } from '../models/Category';
import { Enquiry } from '../models/Enquiry';
import { User } from '../models/User';
import { Feedback } from '../models/Feedback';

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function daysAgoUtc(days: number): Date {
  const d = startOfUtcDay(new Date());
  d.setUTCDate(d.getUTCDate() - days);
  return d;
}

function monthStartUtc(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

export const getDashboardStats = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const now = new Date();
    const todayStart = startOfUtcDay(now);
    const last7Start = daysAgoUtc(6);
    const last30Start = daysAgoUtc(29);
    const trendStart = daysAgoUtc(13);
    const monthTrendStart = monthStartUtc(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)));

    const [
      totalProducts,
      totalCategories,
      totalEnquiries,
      pendingEnquiries,
      processedEnquiries,
      totalUsers,
      totalCustomers,
      newUsersToday,
      newUsersLast7Days,
      newUsersLast30Days,
      totalFeedback,
      newFeedback,
      stockBreakdown,
      recentEnquiries,
      recentFeedback,
      dailyAcquisition,
      dailyEnquiryTrend,
      monthlyEnquiryTrend,
    ] = await Promise.all([
      Product.countDocuments(),
      Category.countDocuments(),
      Enquiry.countDocuments(),
      Enquiry.countDocuments({ status: 'pending' }),
      Enquiry.countDocuments({ status: { $in: ['reviewed', 'quoted', 'resolved', 'cancelled'] } }),
      User.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ createdAt: { $gte: todayStart } }),
      User.countDocuments({ createdAt: { $gte: last7Start } }),
      User.countDocuments({ createdAt: { $gte: last30Start } }),
      Feedback.countDocuments(),
      Feedback.countDocuments({ status: 'new' }),
      Product.aggregate([{ $group: { _id: '$stockStatus', count: { $sum: 1 } } }]),
      Enquiry.find().sort({ createdAt: -1 }).limit(5),
      Feedback.find().sort({ createdAt: -1 }).limit(5),
      User.aggregate([
        { $match: { createdAt: { $gte: trendStart } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Enquiry.aggregate([
        { $match: { createdAt: { $gte: trendStart } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Enquiry.aggregate([
        { $match: { createdAt: { $gte: monthTrendStart } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const stockMap: Record<string, number> = {
      in_stock: 0,
      low_stock: 0,
      made_to_order: 0,
      out_of_stock: 0,
      unverified: 0,
    };
    stockBreakdown.forEach((item: { _id: string; count: number }) => {
      stockMap[item._id] = item.count;
    });

    res.status(200).json({
      success: true,
      stats: {
        totalProducts,
        totalCategories,
        totalEnquiries,
        pendingEnquiries,
        processedEnquiries,
        totalUsers,
        totalCustomers,
        newUsersToday,
        newUsersLast7Days,
        newUsersLast30Days,
        totalFeedback,
        newFeedback,
        stockStatus: stockMap,
        recentEnquiries,
        recentFeedback: recentFeedback.map((f) => ({
          _id: f._id,
          name: f.name,
          companyName: f.companyName || '',
          rating: typeof f.rating === 'number' ? f.rating : null,
          message: f.message,
          status: f.status,
          createdAt: f.createdAt,
          page: f.page || '',
        })),
        dailyAcquisition: dailyAcquisition.map((d: { _id: string; count: number }) => ({ date: d._id, count: d.count })),
        dailyEnquiryTrend: dailyEnquiryTrend.map((d: { _id: string; count: number }) => ({ date: d._id, count: d.count })),
        monthlyEnquiryTrend: monthlyEnquiryTrend.map((d: { _id: string; count: number }) => ({ month: d._id, count: d.count })),
      },
    });
  } catch (error) {
    next(error);
  }
};
