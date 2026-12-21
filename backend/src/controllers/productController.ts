import { Request, Response, NextFunction } from 'express';
import { Product } from '../models/Product';
import { Category } from '../models/Category';
import { slugify } from '../utils/slugify';

export const getProducts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const {
      search,
      category,
      brand,
      minPrice,
      maxPrice,
      specificationKey,
      specificationValue,
      stockStatus,
      isFeatured,
      status = 'active',
      sortBy = 'newest',
      page = '1',
      limit = '12',
    } = req.query;

    const query: Record<string, any> = {};

    // Status filter
    if (status !== 'all') {
      query.status = status;
    }

    // Category filter (handles slug or ObjectId)
    if (category) {
      if ((category as string).match(/^[0-9a-fA-F]{24}$/)) {
        query.category = category;
      } else {
        const foundCategory = await Category.findOne({ slug: category });
        if (foundCategory) {
          query.category = foundCategory._id;
        } else {
          // If category slug doesn't exist, return empty result
          res.status(200).json({
            success: true,
            products: [],
            total: 0,
            page: 1,
            totalPages: 0,
          });
          return;
        }
      }
    }

    // Brand filter (single or comma-separated)
    if (brand) {
      const brands = (brand as string).split(',').map((b) => b.trim());
      query.brand = { $in: brands };
    }

    // Price range filter
    if (minPrice !== undefined || maxPrice !== undefined) {
      query.priceAvailable = true;
      query.pricePaise = {};
      if (minPrice !== undefined && minPrice !== '') {
        query.pricePaise.$gte = Math.round(Number(minPrice) * 100);
      }
      if (maxPrice !== undefined && maxPrice !== '') {
        query.pricePaise.$lte = Math.round(Number(maxPrice) * 100);
      }
    }

    const specKey = typeof specificationKey === 'string' ? specificationKey.trim() : '';
    const specValue = typeof specificationValue === 'string' ? specificationValue.trim() : '';
    if (Boolean(specKey) !== Boolean(specValue)) {
      res.status(400).json({
        success: false,
        message: 'Both specificationKey and specificationValue are required for specification filtering.',
      });
      return;
    }
    if (specKey && specValue) {
      if (!/^[\w ()/:,-]{1,100}$/.test(specKey) || specValue.length > 120) {
        res.status(400).json({
          success: false,
          message: 'Specification filter is invalid.',
        });
        return;
      }
      const escapedValue = specValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query[`specifications.${specKey}`] = { $regex: escapedValue, $options: 'i' };
    }

    // Stock status filter
    if (stockStatus) {
      const statuses = (stockStatus as string).split(',').map((s) => s.trim());
      query.stockStatus = { $in: statuses };
    }

    // Featured filter
    if (isFeatured !== undefined) {
      query.isFeatured = isFeatured === 'true';
    }

    // Text search filter
    if (search && (search as string).trim() !== '') {
      const term = (search as string).trim();
      query.$or = [
        { name: { $regex: term, $options: 'i' } },
        { description: { $regex: term, $options: 'i' } },
        { brand: { $regex: term, $options: 'i' } },
        { sku: { $regex: term, $options: 'i' } },
      ];
    }

    // Sorting options
    let sortOptions: Record<string, 1 | -1> = { createdAt: -1 };
    switch (sortBy) {
      case 'price-asc':
        sortOptions = { priceAvailable: -1, pricePaise: 1 };
        break;
      case 'price-desc':
        sortOptions = { priceAvailable: -1, pricePaise: -1 };
        break;
      case 'name-asc':
        sortOptions = { name: 1 };
        break;
      case 'name-desc':
        sortOptions = { name: -1 };
        break;
      case 'featured':
        sortOptions = { isFeatured: -1, createdAt: -1 };
        break;
      case 'newest':
      default:
        sortOptions = { createdAt: -1 };
        break;
    }

    // Pagination
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate('category', 'name slug icon')
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum),
      Product.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limitNum);

    res.status(200).json({
      success: true,
      products,
      total,
      page: pageNum,
      totalPages,
      limit: limitNum,
    });
  } catch (error) {
    next(error);
  }
};

export const getProductByIdOrSlug = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { idOrSlug } = req.params;
    let product = null;

    if (idOrSlug.match(/^[0-9a-fA-F]{24}$/)) {
      product = await Product.findOne({ _id: idOrSlug, status: 'active' }).populate('category', 'name slug icon description');
    }
    if (!product) {
      product = await Product.findOne({ slug: idOrSlug, status: 'active' }).populate('category', 'name slug icon description');
    }

    if (!product) {
      res.status(404).json({
        success: false,
        message: `Product '${idOrSlug}' not found.`,
      });
      return;
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
};

export const createProduct = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const productData = { ...req.body };
    productData.pricePaise = Math.round(Number(productData.price) * 100);
    delete productData.price;
    productData.currency = 'INR';
    productData.dataOrigin = 'vendor';

    // Auto-generate slug if not provided
    if (!productData.slug) {
      productData.slug = slugify(productData.name) + '-' + Math.random().toString(36).substring(2, 6);
    }

    const product = await Product.create(productData);
    const populated = await product.populate('category', 'name slug icon');

    res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };
    if (updateData.price !== undefined) {
      updateData.pricePaise = Math.round(Number(updateData.price) * 100);
      delete updateData.price;
    }
    if (updateData.currency !== undefined && updateData.currency !== 'INR') {
      res.status(400).json({ success: false, message: 'Product currency must be INR.' });
      return;
    }
    updateData.currency = 'INR';

    const product = await Product.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate('category', 'name slug icon');

    if (!product) {
      res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      product,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

export const getProductBrands = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { category } = req.query;
    const match: Record<string, any> = { status: 'active' };

    if (category) {
      if ((category as string).match(/^[0-9a-fA-F]{24}$/)) {
        match.category = category;
      } else {
        const found = await Category.findOne({ slug: category });
        if (!found) {
          res.status(200).json({ success: true, brands: [] });
          return;
        }
        match.category = found._id;
      }
    }

    const brands = await Product.distinct('brand', match);
    res.status(200).json({
      success: true,
      brands: brands.sort(),
    });
  } catch (error) {
    next(error);
  }
};
