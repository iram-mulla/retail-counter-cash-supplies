import { Request, Response, NextFunction } from 'express';
import { Product } from '../models/Product';
import { Category } from '../models/Category';
import mongoose from 'mongoose';
import { slugify } from '../utils/slugify';
import { productImageExists } from '../services/images/productImageService';
import {
  escapeRegex,
  getCsvQueryParam,
  getCsvStringsQueryParam,
  getEnumQueryParam,
  getPositiveIntQueryParam,
  getPriceQueryParam,
  getScalarQueryParam,
  sendQueryValidationError,
} from '../utils/queryParams';

const PRODUCT_STATUSES = ['active', 'draft', 'archived'] as const;
const STOCK_STATUSES = ['in_stock', 'low_stock', 'made_to_order', 'out_of_stock', 'unverified'] as const;
const SORT_OPTIONS = ['price-asc', 'price-desc', 'name-asc', 'name-desc', 'featured', 'newest'] as const;
const MAX_SEARCH_LENGTH = 100;

async function findProductCategory(category: string) {
  return mongoose.isValidObjectId(category)
    ? Category.findById(category)
    : Category.findOne({ slug: category });
}

export const getProducts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const statusParam = getEnumQueryParam(
      req.query.status,
      'status',
      ['all', ...PRODUCT_STATUSES],
      'active'
    );
    if (!statusParam.ok) {
      sendQueryValidationError(res, statusParam.message);
      return;
    }
    const categoryParam = getScalarQueryParam(req.query.category, 'category', 100);
    if (!categoryParam.ok) {
      sendQueryValidationError(res, categoryParam.message);
      return;
    }
    const brandParam = getCsvStringsQueryParam(req.query.brand, 'brand', 10, 60);
    if (!brandParam.ok) {
      sendQueryValidationError(res, brandParam.message);
      return;
    }
    const minPriceParam = getPriceQueryParam(req.query.minPrice, 'minPrice');
    if (!minPriceParam.ok) {
      sendQueryValidationError(res, minPriceParam.message);
      return;
    }
    const maxPriceParam = getPriceQueryParam(req.query.maxPrice, 'maxPrice');
    if (!maxPriceParam.ok) {
      sendQueryValidationError(res, maxPriceParam.message);
      return;
    }
    const specKeyParam = getScalarQueryParam(req.query.specificationKey, 'specificationKey', 100);
    if (!specKeyParam.ok) {
      sendQueryValidationError(res, specKeyParam.message);
      return;
    }
    const specValueParam = getScalarQueryParam(req.query.specificationValue, 'specificationValue', 120);
    if (!specValueParam.ok) {
      sendQueryValidationError(res, specValueParam.message);
      return;
    }
    const stockStatusParam = getCsvQueryParam(req.query.stockStatus, 'stockStatus', STOCK_STATUSES, 5);
    if (!stockStatusParam.ok) {
      sendQueryValidationError(res, stockStatusParam.message);
      return;
    }
    const isFeaturedParam = getEnumQueryParam(req.query.isFeatured, 'isFeatured', ['true', 'false']);
    if (!isFeaturedParam.ok) {
      sendQueryValidationError(res, isFeaturedParam.message);
      return;
    }
    const searchParam = getScalarQueryParam(req.query.search, 'search', MAX_SEARCH_LENGTH);
    if (!searchParam.ok) {
      sendQueryValidationError(res, searchParam.message);
      return;
    }
    const sortByParam = getEnumQueryParam(req.query.sortBy, 'sortBy', SORT_OPTIONS, 'newest');
    if (!sortByParam.ok) {
      sendQueryValidationError(res, sortByParam.message);
      return;
    }
    const pageParam = getPositiveIntQueryParam(req.query.page, 'page', 1, 1000);
    if (!pageParam.ok) {
      sendQueryValidationError(res, pageParam.message);
      return;
    }
    const limitParam = getPositiveIntQueryParam(req.query.limit, 'limit', 12, 100);
    if (!limitParam.ok) {
      sendQueryValidationError(res, limitParam.message);
      return;
    }

    if (
      minPriceParam.value !== undefined &&
      maxPriceParam.value !== undefined &&
      minPriceParam.value > maxPriceParam.value
    ) {
      sendQueryValidationError(res, 'minPrice must not exceed maxPrice.');
      return;
    }

    const status = statusParam.value;
    const category = categoryParam.value;
    const brands = brandParam.value;
    const specKey = specKeyParam.value || '';
    const specValue = specValueParam.value || '';
    const statuses = stockStatusParam.value;
    const search = searchParam.value;
    const sortBy = sortByParam.value;
    const pageNum = pageParam.value;
    const limitNum = limitParam.value;

    const query: Record<string, any> = {};

    // Status filter
    if (status !== 'all') {
      query.status = status;
    }

    // Category filter (handles slug or ObjectId)
    if (category) {
      if (/^[0-9a-fA-F]{24}$/.test(category)) {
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
            limit: limitParam.value,
            totalPages: 0,
          });
          return;
        }
      }
    }

    // Brand filter (single or comma-separated)
    if (brands) {
      query.brand = { $in: brands };
    }

    // Price range filter
    if (minPriceParam.value !== undefined || maxPriceParam.value !== undefined) {
      query.priceAvailable = true;
      query.pricePaise = {};
      if (minPriceParam.value !== undefined) {
        query.pricePaise.$gte = Math.round(minPriceParam.value * 100);
      }
      if (maxPriceParam.value !== undefined) {
        query.pricePaise.$lte = Math.round(maxPriceParam.value * 100);
      }
    }

    if (Boolean(specKey) !== Boolean(specValue)) {
      res.status(400).json({
        success: false,
        message: 'Both specificationKey and specificationValue are required for specification filtering.',
      });
      return;
    }
    if (specKey && specValue) {
      if (!/^[\w ()/:,-]{1,100}$/.test(specKey)) {
        res.status(400).json({
          success: false,
          message: 'Specification filter is invalid.',
        });
        return;
      }
      query[`specifications.${specKey}`] = { $regex: escapeRegex(specValue), $options: 'i' };
    }

    // Stock status filter
    if (statuses) {
      query.stockStatus = { $in: statuses };
    }

    // Featured filter
    if (isFeaturedParam.value !== undefined) {
      query.isFeatured = isFeaturedParam.value === 'true';
    }

    // Text search filter: escaped literal substring with a capped length
    if (search) {
      const escapedTerm = escapeRegex(search);
      query.$or = [
        { name: { $regex: escapedTerm, $options: 'i' } },
        { description: { $regex: escapedTerm, $options: 'i' } },
        { brand: { $regex: escapedTerm, $options: 'i' } },
        { sku: { $regex: escapedTerm, $options: 'i' } },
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
    const skip = (pageNum - 1) * limitNum;

    const productQuery = Product.find(query);
    if (req.user?.role === 'admin') productQuery.select('+vendorReference');
    const [products, total] = await Promise.all([
      productQuery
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

    const category = await findProductCategory(String(productData.category));
    if (!category) {
      res.status(400).json({ success: false, message: 'Select an existing product category.' });
      return;
    }
    productData.category = category._id;
    if (!(await Promise.all(productData.images.map(productImageExists))).every(Boolean)) {
      res.status(400).json({
        success: false,
        message: 'A local product image reference does not exist. Upload the image before saving the product.',
      });
      return;
    }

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
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ success: false, message: 'Product not found.' });
      return;
    }
    const updateData = { ...req.body };
    if (updateData.category !== undefined) {
      const category = await findProductCategory(String(updateData.category));
      if (!category) {
        res.status(400).json({ success: false, message: 'Select an existing product category.' });
        return;
      }
      updateData.category = category._id;
    }
    if (
      updateData.images !== undefined &&
      !(await Promise.all(updateData.images.map(productImageExists))).every(Boolean)
    ) {
      res.status(400).json({
        success: false,
        message: 'A local product image reference does not exist. Upload the image before saving the product.',
      });
      return;
    }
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
      returnDocument: 'after',
      runValidators: true,
    })
      .select('+vendorReference')
      .populate('category', 'name slug icon');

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
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ success: false, message: 'Product not found.' });
      return;
    }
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
    const categoryParam = getScalarQueryParam(req.query.category, 'category', 100);
    if (!categoryParam.ok) {
      sendQueryValidationError(res, categoryParam.message);
      return;
    }
    const category = categoryParam.value;
    const match: Record<string, any> = { status: 'active' };

    if (category) {
      if (/^[0-9a-fA-F]{24}$/.test(category)) {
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
