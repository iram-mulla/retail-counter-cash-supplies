import { Request, Response, NextFunction } from 'express';
import { Category } from '../models/Category';
import { Product } from '../models/Product';
import { slugify } from '../utils/slugify';

export const getAllCategories = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { includeInactive } = req.query;
    const filter = includeInactive === 'true' ? {} : { isActive: true };

    const categories = await Category.find(filter).sort({ displayOrder: 1, name: 1 });

    // Enrich with product counts
    const counts = await Product.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    const countMap: Record<string, number> = {};
    counts.forEach((item) => {
      countMap[item._id.toString()] = item.count;
    });

    const enriched = categories.map((cat) => ({
      ...cat.toObject(),
      productCount: countMap[cat._id.toString()] || 0,
    }));

    res.status(200).json({
      success: true,
      count: enriched.length,
      categories: enriched,
    });
  } catch (error) {
    next(error);
  }
};

export const getCategoryByIdOrSlug = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { idOrSlug } = req.params;
    let category = null;

    if (idOrSlug.match(/^[0-9a-fA-F]{24}$/)) {
      category = await Category.findById(idOrSlug);
    }
    if (!category) {
      category = await Category.findOne({ slug: idOrSlug });
    }

    if (!category) {
      res.status(404).json({
        success: false,
        message: `Category '${idOrSlug}' not found.`,
      });
      return;
    }
    if (!category.isActive && req.user?.role !== 'admin') {
      res.status(404).json({
        success: false,
        message: `Category '${idOrSlug}' not found.`,
      });
      return;
    }

    const productCount = await Product.countDocuments({ category: category._id, status: 'active' });

    res.status(200).json({
      success: true,
      category: {
        ...category.toObject(),
        productCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, description, icon, imageUrl, displayOrder, isActive } = req.body;

    const slug = slugify(name);
    const existing = await Category.findOne({ $or: [{ name }, { slug }] });
    if (existing) {
      res.status(409).json({
        success: false,
        message: 'A category with this name or slug already exists.',
      });
      return;
    }

    const category = await Category.create({
      name,
      slug,
      description,
      icon: icon || 'Package',
      imageUrl: imageUrl || '',
      displayOrder: displayOrder !== undefined ? displayOrder : 0,
      isActive: isActive !== undefined ? isActive : true,
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      category,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      res.status(404).json({ success: false, message: 'Category not found.' });
      return;
    }
    const updateData = { ...req.body };

    if (updateData.name) {
      updateData.slug = slugify(updateData.name);
      const existing = await Category.findOne({
        _id: { $ne: id },
        $or: [{ name: updateData.name }, { slug: updateData.slug }],
      });
      if (existing) {
        res.status(409).json({
          success: false,
          message: 'A category with this name or slug already exists.',
        });
        return;
      }
    }

    const category = await Category.findByIdAndUpdate(id, updateData, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!category) {
      res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Category updated successfully.',
      category,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      res.status(404).json({ success: false, message: 'Category not found.' });
      return;
    }

    // Check if products are attached to this category
    const associatedProducts = await Product.countDocuments({ category: id });
    if (associatedProducts > 0) {
      res.status(400).json({
        success: false,
        message: `Cannot delete category. There are ${associatedProducts} products assigned to it. Reassign or remove them first.`,
      });
      return;
    }

    const category = await Category.findByIdAndDelete(id);
    if (!category) {
      res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
